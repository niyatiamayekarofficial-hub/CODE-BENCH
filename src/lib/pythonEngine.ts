import type { RunOutput } from './types';

// Clean, zero-dependency, browser-native Python 3 interpreter supporting
// variables, f-strings, arithmetic, strings/lists/dicts/sets/tuples, slicing,
// list comprehensions, if/elif/else, for/while/break/continue, def/return/defaults,
// recursion, lambda, classes, try/except, and core built-ins.

type PyVal = unknown;

class ReturnSignal {
  constructor(public value: PyVal) {}
}
class BreakSignal {}
class ContinueSignal {}
class PyError extends Error {
  constructor(public pyType: string, message: string) {
    super(`${pyType}: ${message}`);
  }
}

interface PyFunc {
  __pyFunc: true;
  name: string;
  params: { name: string; defaultVal?: PyVal; hasDefault: boolean }[];
  body: Stmt[];
  closure: Env;
}

interface PyClass {
  __pyClass: true;
  name: string;
  methods: Map<string, PyFunc>;
}

interface PyInstance {
  __pyInstance: true;
  klass: PyClass;
  attrs: Map<string, PyVal>;
}

interface PySet {
  __pySet: true;
  values: Set<PyVal>;
}

class Env {
  vars = new Map<string, PyVal>();
  constructor(public parent: Env | null = null) {}
  get(name: string): PyVal {
    if (this.vars.has(name)) return this.vars.get(name);
    if (this.parent) return this.parent.get(name);
    throw new PyError('NameError', `name '${name}' is not defined`);
  }
  set(name: string, val: PyVal) {
    this.vars.set(name, val);
  }
  has(name: string): boolean {
    if (this.vars.has(name)) return true;
    return this.parent ? this.parent.has(name) : false;
  }
}

type Stmt =
  | { type: 'assign'; target: string; op: string; expr: string; line: number }
  | { type: 'attr_assign'; obj: string; attr: string; expr: string; line: number }
  | { type: 'index_assign'; obj: string; idx: string; expr: string; line: number }
  | { type: 'expr'; expr: string; line: number }
  | { type: 'pass'; line: number }
  | { type: 'break'; line: number }
  | { type: 'continue'; line: number }
  | { type: 'return'; expr: string; line: number }
  | { type: 'raise'; expr: string; line: number }
  | { type: 'if'; branches: { cond: string; body: Stmt[] }[]; elseBody: Stmt[]; line: number }
  | { type: 'for'; targets: string[]; iterExpr: string; body: Stmt[]; line: number }
  | { type: 'while'; cond: string; body: Stmt[]; line: number }
  | { type: 'def'; name: string; params: string; body: Stmt[]; line: number }
  | { type: 'class'; name: string; body: Stmt[]; line: number }
  | { type: 'try'; body: Stmt[]; handlers: { excType: string; varName: string; body: Stmt[] }[]; finallyBody: Stmt[]; line: number };

function isPyFunc(v: PyVal): v is PyFunc {
  return Boolean(v && typeof v === 'object' && (v as PyFunc).__pyFunc);
}
function isPyClass(v: PyVal): v is PyClass {
  return Boolean(v && typeof v === 'object' && (v as PyClass).__pyClass);
}
function isPyInstance(v: PyVal): v is PyInstance {
  return Boolean(v && typeof v === 'object' && (v as PyInstance).__pyInstance);
}
function isPySet(v: PyVal): v is PySet {
  return Boolean(v && typeof v === 'object' && (v as PySet).__pySet);
}

function pyTruth(v: PyVal): boolean {
  if (v === null || v === undefined || v === false) return false;
  if (typeof v === 'number') return v !== 0;
  if (typeof v === 'string') return v.length > 0;
  if (Array.isArray(v)) return v.length > 0;
  if (isPySet(v)) return v.values.size > 0;
  if (typeof v === 'object') return Object.keys(v as Record<string, unknown>).length > 0;
  return true;
}

function pyRepr(v: PyVal): string {
  if (v === null || v === undefined) return 'None';
  if (v === true) return 'True';
  if (v === false) return 'False';
  if (typeof v === 'string') return `'${v}'`;
  if (Array.isArray(v)) return `[${v.map(pyRepr).join(', ')}]`;
  if (isPySet(v)) return `{${Array.from(v.values).map(pyRepr).join(', ')}}`;
  if (isPyInstance(v)) return `<${v.klass.name} object>`;
  if (typeof v === 'object') {
    const entries = Object.entries(v as Record<string, PyVal>).map(
      ([k, val]) => `${pyRepr(k)}: ${pyRepr(val)}`
    );
    return `{${entries.join(', ')}}`;
  }
  return String(v);
}

function pyStr(v: PyVal): string {
  if (typeof v === 'string') return v;
  return pyRepr(v);
}

function stripComment(line: string): string {
  let quote: string | null = null;
  let i = 0;
  while (i < line.length) {
    const ch = line[i];
    if (quote) {
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
    } else {
      if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '#') return line.slice(0, i);
    }
    i++;
  }
  return line;
}

function splitTopLevel(s: string, sep: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quote) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(' || ch === '[' || ch === '{') depth++;
    else if (ch === ')' || ch === ']' || ch === '}') depth--;
    else if (depth === 0 && s.startsWith(sep, i)) {
      parts.push(s.slice(start, i));
      start = i + sep.length;
      i += sep.length - 1;
    }
  }
  parts.push(s.slice(start));
  return parts;
}

function joinMultilineStatements(rawLines: string[]): { indent: number; text: string; line: number }[] {
  const logical: { indent: number; text: string; line: number }[] = [];
  let buffer = '';
  let bufferIndent = 0;
  let bufferLine = 1;
  let depth = 0;

  for (let idx = 0; idx < rawLines.length; idx++) {
    const cleaned = stripComment(rawLines[idx]).replace(/\s+$/, '');
    if (depth === 0) {
      if (!cleaned.trim()) continue;
      const m = cleaned.match(/^([ \t]*)/);
      bufferIndent = (m ? m[1] : '').replace(/\t/g, '    ').length;
      bufferLine = idx + 1;
      buffer = cleaned.trim();
    } else {
      buffer += ' ' + cleaned.trim();
    }
    // Update bracket depth outside strings
    let quote: string | null = null;
    depth = 0;
    for (let i = 0; i < buffer.length; i++) {
      const ch = buffer[i];
      if (quote) {
        if (ch === '\\') {
          i++;
          continue;
        }
        if (ch === quote) quote = null;
      } else {
        if (ch === '"' || ch === "'") quote = ch;
        else if (ch === '(' || ch === '[' || ch === '{') depth++;
        else if (ch === ')' || ch === ']' || ch === '}') depth--;
      }
    }
    if (depth <= 0) {
      depth = 0;
      logical.push({ indent: bufferIndent, text: buffer, line: bufferLine });
      buffer = '';
    }
  }
  if (depth > 0) {
    throw new PyError('SyntaxError', 'Unclosed bracket, brace, or parenthesis.');
  }
  return logical;
}

function findMatchingColonOutsideStrings(text: string): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(' || ch === '[' || ch === '{') depth++;
    else if (ch === ')' || ch === ']' || ch === '}') depth--;
    else if (ch === ':' && depth === 0) return i;
  }
  return -1;
}

function parseBlock(
  lines: { indent: number; text: string; line: number }[],
  startIdx: number,
  expectedIndent: number
): { stmts: Stmt[]; nextIdx: number } {
  const stmts: Stmt[] = [];
  let i = startIdx;

  while (i < lines.length) {
    const cur = lines[i];
    if (cur.indent < expectedIndent) break;
    if (cur.indent > expectedIndent) {
      throw new PyError('IndentationError', `unexpected indent on line ${cur.line}`);
    }

    const text = cur.text;

    if (text === 'pass') {
      stmts.push({ type: 'pass', line: cur.line });
      i++;
      continue;
    }
    if (text === 'break') {
      stmts.push({ type: 'break', line: cur.line });
      i++;
      continue;
    }
    if (text === 'continue') {
      stmts.push({ type: 'continue', line: cur.line });
      i++;
      continue;
    }
    if (text === 'return' || text.startsWith('return ')) {
      stmts.push({ type: 'return', expr: text.slice(6).trim(), line: cur.line });
      i++;
      continue;
    }
    if (text.startsWith('raise ')) {
      stmts.push({ type: 'raise', expr: text.slice(6).trim(), line: cur.line });
      i++;
      continue;
    }

    // if / elif / else
    if (text.startsWith('if ') && text.endsWith(':')) {
      const branches: { cond: string; body: Stmt[] }[] = [];
      let elseBody: Stmt[] = [];
      const cond = text.slice(3, -1).trim();
      i++;
      if (i >= lines.length || lines[i].indent <= expectedIndent) {
        throw new PyError('IndentationError', `expected an indented block after 'if' on line ${cur.line}`);
      }
      const res = parseBlock(lines, i, lines[i].indent);
      branches.push({ cond, body: res.stmts });
      i = res.nextIdx;

      while (i < lines.length && lines[i].indent === expectedIndent && lines[i].text.startsWith('elif ') && lines[i].text.endsWith(':')) {
        const elifLine = lines[i].line;
        const elifCond = lines[i].text.slice(5, -1).trim();
        i++;
        if (i >= lines.length || lines[i].indent <= expectedIndent) {
          throw new PyError('IndentationError', `expected an indented block after 'elif' on line ${elifLine}`);
        }
        const er = parseBlock(lines, i, lines[i].indent);
        branches.push({ cond: elifCond, body: er.stmts });
        i = er.nextIdx;
      }

      if (i < lines.length && lines[i].indent === expectedIndent && lines[i].text === 'else:') {
        const elseLine = lines[i].line;
        i++;
        if (i >= lines.length || lines[i].indent <= expectedIndent) {
          throw new PyError('IndentationError', `expected an indented block after 'else' on line ${elseLine}`);
        }
        const elr = parseBlock(lines, i, lines[i].indent);
        elseBody = elr.stmts;
        i = elr.nextIdx;
      }

      stmts.push({ type: 'if', branches, elseBody, line: cur.line });
      continue;
    }

    // for
    if (text.startsWith('for ') && text.endsWith(':')) {
      const header = text.slice(4, -1);
      const inIdx = header.indexOf(' in ');
      if (inIdx === -1) throw new PyError('SyntaxError', `invalid for loop on line ${cur.line}`);
      const targets = header
        .slice(0, inIdx)
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const iterExpr = header.slice(inIdx + 4).trim();
      i++;
      if (i >= lines.length || lines[i].indent <= expectedIndent) {
        throw new PyError('IndentationError', `expected an indented block after 'for' on line ${cur.line}`);
      }
      const res = parseBlock(lines, i, lines[i].indent);
      stmts.push({ type: 'for', targets, iterExpr, body: res.stmts, line: cur.line });
      i = res.nextIdx;
      continue;
    }

    // while
    if (text.startsWith('while ') && text.endsWith(':')) {
      const cond = text.slice(6, -1).trim();
      i++;
      if (i >= lines.length || lines[i].indent <= expectedIndent) {
        throw new PyError('IndentationError', `expected an indented block after 'while' on line ${cur.line}`);
      }
      const res = parseBlock(lines, i, lines[i].indent);
      stmts.push({ type: 'while', cond, body: res.stmts, line: cur.line });
      i = res.nextIdx;
      continue;
    }

    // def
    if (text.startsWith('def ') && text.endsWith(':')) {
      const m = text.match(/^def\s+([A-Za-z_]\w*)\s*\((.*)\)\s*:$/);
      if (!m) throw new PyError('SyntaxError', `invalid function definition on line ${cur.line}`);
      i++;
      if (i >= lines.length || lines[i].indent <= expectedIndent) {
        throw new PyError('IndentationError', `expected an indented block after 'def' on line ${cur.line}`);
      }
      const res = parseBlock(lines, i, lines[i].indent);
      stmts.push({ type: 'def', name: m[1], params: m[2], body: res.stmts, line: cur.line });
      i = res.nextIdx;
      continue;
    }

    // class
    if (text.startsWith('class ') && text.endsWith(':')) {
      const m = text.match(/^class\s+([A-Za-z_]\w*)(?:\([^)]*\))?\s*:$/);
      if (!m) throw new PyError('SyntaxError', `invalid class definition on line ${cur.line}`);
      i++;
      if (i >= lines.length || lines[i].indent <= expectedIndent) {
        throw new PyError('IndentationError', `expected an indented block after 'class' on line ${cur.line}`);
      }
      const res = parseBlock(lines, i, lines[i].indent);
      stmts.push({ type: 'class', name: m[1], body: res.stmts, line: cur.line });
      i = res.nextIdx;
      continue;
    }

    // try / except / finally
    if (text === 'try:') {
      i++;
      if (i >= lines.length || lines[i].indent <= expectedIndent) {
        throw new PyError('IndentationError', `expected an indented block after 'try' on line ${cur.line}`);
      }
      const tryRes = parseBlock(lines, i, lines[i].indent);
      i = tryRes.nextIdx;
      const handlers: { excType: string; varName: string; body: Stmt[] }[] = [];
      let finallyBody: Stmt[] = [];

      while (i < lines.length && lines[i].indent === expectedIndent && lines[i].text.startsWith('except') && lines[i].text.endsWith(':')) {
        const hm = lines[i].text.match(/^except(?:\s+([A-Za-z_]\w*)(?:\s+as\s+([A-Za-z_]\w*))?)?\s*:$/);
        if (!hm) throw new PyError('SyntaxError', `invalid except clause on line ${lines[i].line}`);
        i++;
        if (i >= lines.length || lines[i].indent <= expectedIndent) {
          throw new PyError('IndentationError', `expected an indented block after 'except'`);
        }
        const hr = parseBlock(lines, i, lines[i].indent);
        handlers.push({ excType: hm[1] || '', varName: hm[2] || '', body: hr.stmts });
        i = hr.nextIdx;
      }

      if (i < lines.length && lines[i].indent === expectedIndent && lines[i].text === 'finally:') {
        i++;
        const fr = parseBlock(lines, i, lines[i].indent);
        finallyBody = fr.stmts;
        i = fr.nextIdx;
      }

      stmts.push({ type: 'try', body: tryRes.stmts, handlers, finallyBody, line: cur.line });
      continue;
    }

    // Check assignments (avoid matching ==, !=, <=, >=)
    const assignMatch = findAssignment(text);
    if (assignMatch) {
      const { lhs, op, rhs } = assignMatch;
      const attrM = lhs.match(/^(.+)\.([A-Za-z_]\w*)$/);
      const idxM = lhs.match(/^(.+)\[(.+)\]$/);
      if (attrM && op === '=') {
        stmts.push({ type: 'attr_assign', obj: attrM[1].trim(), attr: attrM[2], expr: rhs, line: cur.line });
      } else if (idxM && op === '=') {
        stmts.push({ type: 'index_assign', obj: idxM[1].trim(), idx: idxM[2].trim(), expr: rhs, line: cur.line });
      } else {
        stmts.push({ type: 'assign', target: lhs, op, expr: rhs, line: cur.line });
      }
      i++;
      continue;
    }

    stmts.push({ type: 'expr', expr: text, line: cur.line });
    i++;
  }

  return { stmts, nextIdx: i };
}

function findAssignment(text: string): { lhs: string; op: string; rhs: string } | null {
  let depth = 0;
  let quote: string | null = null;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(' || ch === '[' || ch === '{') depth++;
    else if (ch === ')' || ch === ']' || ch === '}') depth--;
    else if (depth === 0) {
      for (const op of ['+=', '-=', '*=', '/=', '=']) {
        if (text.startsWith(op, i)) {
          const prev = text[i - 1];
          const next = text[i + op.length];
          if (op === '=' && (prev === '=' || prev === '!' || prev === '<' || prev === '>' || next === '=')) {
            continue;
          }
          return {
            lhs: text.slice(0, i).trim(),
            op,
            rhs: text.slice(i + op.length).trim(),
          };
        }
      }
    }
  }
  return null;
}

function findBinaryOp(expr: string, ops: string[]): { left: string; op: string; right: string } | null {
  let depth = 0;
  let quote: string | null = null;
  // Scan right to left for left-associativity
  for (let i = expr.length - 1; i >= 0; i--) {
    const ch = expr[i];
    // Re-check quote cleanly using forward map? Simpler: track forward matches
  }
  void quote;
  void depth;
  let lastIdx = -1;
  let lastOp = '';
  let d = 0;
  let q: string | null = null;

  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (q) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === q) q = null;
      continue;
    }
    if (ch === '"' || ch === "'") q = ch;
    else if (ch === '(' || ch === '[' || ch === '{') d++;
    else if (ch === ')' || ch === ']' || ch === '}') d--;
    else if (d === 0) {
      for (const op of ops) {
        if (expr.startsWith(op, i)) {
          const isWord = /^[a-z]+$/i.test(op.trim());
          if (isWord) {
            if (!op.startsWith(' ')) {
              const before = i === 0 ? ' ' : expr[i - 1];
              if (/[A-Za-z0-9_]/.test(before)) continue;
            }
            if (!op.endsWith(' ')) {
              const after = expr[i + op.length] ?? ' ';
              if (/[A-Za-z0-9_]/.test(after)) continue;
            }
          }
          // Skip unary + / -
          if ((op === '+' || op === '-') && i > 0) {
            const prevNonSpace = expr.slice(0, i).trim().slice(-1);
            if (!prevNonSpace || '+-*/%(=,[{:<>!'.includes(prevNonSpace)) continue;
          }
          if ((op === '+' || op === '-') && i === 0) continue;
          // Skip ** when checking *
          if (op === '*' && (expr[i + 1] === '*' || expr[i - 1] === '*')) continue;
          if (op === '/' && (expr[i + 1] === '/' || expr[i - 1] === '/')) continue;
          if (op === '<' && expr[i + 1] === '=') continue;
          if (op === '>' && expr[i + 1] === '=') continue;
          if (op === '=' && expr[i + 1] === '=') continue;
          if (op === 'in') {
            // handled in comparison
          }
          lastIdx = i;
          lastOp = op;
          i += op.length - 1;
          break;
        }
      }
    }
  }

  if (lastIdx === -1) return null;
  return {
    left: expr.slice(0, lastIdx).trim(),
    op: lastOp.trim(),
    right: expr.slice(lastIdx + lastOp.length).trim(),
  };
}

function unescapeStr(s: string): string {
  return s
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\\'/g, "'")
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, '\\');
}

function isWrapped(expr: string, open: string, close: string): boolean {
  if (!expr.startsWith(open) || !expr.endsWith(close)) return false;
  let d = 0;
  let q: string | null = null;
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (q) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === q) q = null;
      continue;
    }
    if (ch === '"' || ch === "'") q = ch;
    else if (ch === open) d++;
    else if (ch === close) {
      d--;
      if (d === 0 && i < expr.length - 1) return false;
    }
  }
  return d === 0;
}

function isStringLiteral(expr: string): boolean {
  const q = expr[0];
  if (q !== "'" && q !== '"') return false;
  let i = 1;
  while (i < expr.length) {
    if (expr[i] === '\\') {
      i += 2;
      continue;
    }
    if (expr[i] === q) return i === expr.length - 1;
    i++;
  }
  return false;
}

export function runPython(code: string): RunOutput {
  const start = performance.now();
  const stdout: string[] = [];
  let steps = 0;
  const MAX_STEPS = 40000;

  const tick = () => {
    steps++;
    if (steps > MAX_STEPS) {
      throw new PyError('RuntimeError', 'Execution stopped: loop ran too many iterations.');
    }
  };

  function callValue(fn: PyVal, args: PyVal[], kwargs: Record<string, PyVal>): PyVal {
    if (typeof fn === 'function') {
      return (fn as (...a: unknown[]) => unknown)(...args, ...(Object.keys(kwargs).length ? [{ __kwargs: kwargs }] : []));
    }
    if (isPyClass(fn)) {
      const inst: PyInstance = { __pyInstance: true, klass: fn, attrs: new Map() };
      const init = fn.methods.get('__init__');
      if (init) {
        callPyFunc(init, [inst, ...args], kwargs);
      }
      return inst;
    }
    if (isPyFunc(fn)) {
      return callPyFunc(fn, args, kwargs);
    }
    throw new PyError('TypeError', `'${typeof fn}' object is not callable`);
  }

  function callPyFunc(fn: PyFunc, args: PyVal[], kwargs: Record<string, PyVal>): PyVal {
    const local = new Env(fn.closure);
    fn.params.forEach((p, idx) => {
      if (idx < args.length) {
        local.set(p.name, args[idx]);
      } else if (p.name in kwargs) {
        local.set(p.name, kwargs[p.name]);
      } else if (p.hasDefault) {
        local.set(p.name, p.defaultVal);
      } else {
        throw new PyError('TypeError', `${fn.name}() missing required argument '${p.name}'`);
      }
    });
    try {
      execBlock(fn.body, local);
    } catch (sig) {
      if (sig instanceof ReturnSignal) return sig.value;
      throw sig;
    }
    return null;
  }

  function parseParams(paramStr: string, env: Env): PyFunc['params'] {
    const trimmed = paramStr.trim();
    if (!trimmed) return [];
    return splitTopLevel(trimmed, ',').map((part) => {
      const eq = part.indexOf('=');
      if (eq === -1) {
        return { name: part.trim(), hasDefault: false };
      }
      return {
        name: part.slice(0, eq).trim(),
        defaultVal: evalExpr(part.slice(eq + 1).trim(), env),
        hasDefault: true,
      };
    });
  }

  function evalFString(inner: string, env: Env): string {
    let out = '';
    let i = 0;
    while (i < inner.length) {
      if (inner[i] === '{') {
        if (inner[i + 1] === '{') {
          out += '{';
          i += 2;
          continue;
        }
        let d = 1;
        let j = i + 1;
        while (j < inner.length && d > 0) {
          if (inner[j] === '{') d++;
          else if (inner[j] === '}') d--;
          j++;
        }
        const exprPart = inner.slice(i + 1, j - 1);
        const colonIdx = findMatchingColonOutsideStrings(exprPart);
        if (colonIdx !== -1) {
          const val = evalExpr(exprPart.slice(0, colonIdx).trim(), env);
          const spec = exprPart.slice(colonIdx + 1).trim();
          const fixedMatch = spec.match(/^\.(\d+)f$/);
          if (fixedMatch && typeof val === 'number') {
            out += val.toFixed(Number(fixedMatch[1]));
          } else {
            out += pyStr(val);
          }
        } else {
          out += pyStr(evalExpr(exprPart.trim(), env));
        }
        i = j;
      } else if (inner[i] === '}' && inner[i + 1] === '}') {
        out += '}';
        i += 2;
      } else {
        out += inner[i];
        i++;
      }
    }
    return unescapeStr(out);
  }

  function toIterable(val: PyVal): PyVal[] {
    if (Array.isArray(val)) return val;
    if (typeof val === 'string') return Array.from(val);
    if (isPySet(val)) return Array.from(val.values);
    if (val && typeof val === 'object') return Object.keys(val as Record<string, PyVal>);
    throw new PyError('TypeError', `'${typeof val}' object is not iterable`);
  }

  function getAttr(obj: PyVal, attr: string): PyVal {
    if (isPyInstance(obj)) {
      if (obj.attrs.has(attr)) return obj.attrs.get(attr);
      const method = obj.klass.methods.get(attr);
      if (method) {
        return (...args: unknown[]) => {
          let kwargs: Record<string, PyVal> = {};
          const cleanArgs = [...args];
          const last = cleanArgs[cleanArgs.length - 1];
          if (last && typeof last === 'object' && '__kwargs' in (last as Record<string, unknown>)) {
            kwargs = (cleanArgs.pop() as { __kwargs: Record<string, PyVal> }).__kwargs;
          }
          return callPyFunc(method, [obj, ...cleanArgs], kwargs);
        };
      }
      throw new PyError('AttributeError', `'${obj.klass.name}' object has no attribute '${attr}'`);
    }

    if (typeof obj === 'string') {
      const methods: Record<string, (...a: unknown[]) => unknown> = {
        upper: () => obj.toUpperCase(),
        lower: () => obj.toLowerCase(),
        strip: () => obj.trim(),
        lstrip: () => obj.trimStart(),
        rstrip: () => obj.trimEnd(),
        title: () => obj.replace(/\b\w/g, (c) => c.toUpperCase()),
        capitalize: () => (obj ? obj[0].toUpperCase() + obj.slice(1).toLowerCase() : ''),
        split: (sep?: unknown) => (sep === undefined ? obj.trim().split(/\s+/).filter(Boolean) : obj.split(String(sep))),
        join: (items: unknown) => toIterable(items).map(pyStr).join(obj),
        replace: (a: unknown, b: unknown) => obj.split(String(a)).join(String(b)),
        startswith: (s: unknown) => obj.startsWith(String(s)),
        endswith: (s: unknown) => obj.endsWith(String(s)),
        find: (s: unknown) => obj.indexOf(String(s)),
        count: (s: unknown) => obj.split(String(s)).length - 1,
      };
      if (attr in methods) return methods[attr];
    }

    if (Array.isArray(obj)) {
      const methods: Record<string, (...a: unknown[]) => unknown> = {
        append: (v: unknown) => { obj.push(v); return null; },
        extend: (v: unknown) => { obj.push(...toIterable(v)); return null; },
        pop: (idx?: unknown) => {
          if (idx === undefined) return obj.pop();
          const i = Number(idx);
          return obj.splice(i < 0 ? obj.length + i : i, 1)[0];
        },
        insert: (idx: unknown, v: unknown) => { obj.splice(Number(idx), 0, v); return null; },
        remove: (v: unknown) => {
          const i = obj.findIndex((x) => x === v);
          if (i === -1) throw new PyError('ValueError', 'list.remove(x): x not in list');
          obj.splice(i, 1);
          return null;
        },
        reverse: () => { obj.reverse(); return null; },
        sort: (...args: unknown[]) => {
          let reverse = false;
          let keyFn: PyVal = null;
          const last = args[args.length - 1];
          if (last && typeof last === 'object' && '__kwargs' in (last as Record<string, unknown>)) {
            const kw = (last as { __kwargs: Record<string, PyVal> }).__kwargs;
            if ('reverse' in kw) reverse = Boolean(kw.reverse);
            if ('key' in kw) keyFn = kw.key;
          }
          obj.sort((a, b) => {
            const ka = keyFn ? callValue(keyFn, [a], {}) : a;
            const kb = keyFn ? callValue(keyFn, [b], {}) : b;
            const cmp = ka < kb ? -1 : ka > kb ? 1 : 0;
            return reverse ? -cmp : cmp;
          });
          return null;
        },
        copy: () => [...obj],
        clear: () => { obj.length = 0; return null; },
        count: (v: unknown) => obj.filter((x) => x === v).length,
      };
      if (attr in methods) return methods[attr];
    }

    if (isPySet(obj)) {
      const methods: Record<string, (...a: unknown[]) => unknown> = {
        add: (v: unknown) => { obj.values.add(v); return null; },
        remove: (v: unknown) => { obj.values.delete(v); return null; },
      };
      if (attr in methods) return methods[attr];
    }

    if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
      const rec = obj as Record<string, PyVal>;
      const methods: Record<string, (...a: unknown[]) => unknown> = {
        get: (k: unknown, def: unknown = null) => (String(k) in rec ? rec[String(k)] : def),
        keys: () => Object.keys(rec),
        values: () => Object.values(rec),
        items: () => Object.entries(rec),
        pop: (k: unknown, def?: unknown) => {
          const key = String(k);
          if (key in rec) {
            const v = rec[key];
            delete rec[key];
            return v;
          }
          if (def !== undefined) return def;
          throw new PyError('KeyError', key);
        },
        update: (other: unknown) => {
          if (other && typeof other === 'object') Object.assign(rec, other);
          return null;
        },
      };
      if (attr in methods) return methods[attr];
    }

    throw new PyError('AttributeError', `object has no attribute '${attr}'`);
  }

  function applySlice(seq: PyVal, spec: string, env: Env): PyVal {
    const isStr = typeof seq === 'string';
    const arr = isStr ? Array.from(seq as string) : Array.isArray(seq) ? seq : null;
    if (!arr) throw new PyError('TypeError', 'object is not subscriptable');
    const parts = splitTopLevel(spec, ':');
    const step = parts[2] && parts[2].trim() ? Number(evalExpr(parts[2].trim(), env)) : 1;
    const len = arr.length;
    const norm = (v: number) => (v < 0 ? Math.max(0, len + v) : Math.min(len, v));

    if (step < 0) {
      const startIdx = parts[0]?.trim() ? Number(evalExpr(parts[0].trim(), env)) : len - 1;
      const stopIdx = parts[1]?.trim() ? Number(evalExpr(parts[1].trim(), env)) : -len - 1;
      const s = startIdx < 0 ? len + startIdx : Math.min(len - 1, startIdx);
      const e = stopIdx < 0 ? len + stopIdx : stopIdx;
      const out: PyVal[] = [];
      for (let i = s; i > e && i >= 0; i += step) out.push(arr[i]);
      return isStr ? out.join('') : out;
    }

    const startIdx = parts[0]?.trim() ? norm(Number(evalExpr(parts[0].trim(), env))) : 0;
    const stopIdx = parts[1]?.trim() ? norm(Number(evalExpr(parts[1].trim(), env))) : len;
    const out: PyVal[] = [];
    for (let i = startIdx; i < stopIdx; i += step) out.push(arr[i]);
    return isStr ? out.join('') : out;
  }

  function evalExpr(raw: string, env: Env): PyVal {
    const expr = raw.trim();
    if (!expr) return null;

    // Lambda
    if (expr.startsWith('lambda ') || expr.startsWith('lambda:')) {
      const colon = findMatchingColonOutsideStrings(expr);
      if (colon === -1) throw new PyError('SyntaxError', 'invalid lambda syntax');
      const paramStr = expr.slice(6, colon).trim();
      const bodyExpr = expr.slice(colon + 1).trim();
      return {
        __pyFunc: true,
        name: '<lambda>',
        params: parseParams(paramStr, env),
        body: [{ type: 'return', expr: bodyExpr, line: 0 }],
        closure: env,
      } satisfies PyFunc;
    }

    // Inline ternary: a if cond else b
    const ternIf = findBinaryOp(expr, [' if ']);
    if (ternIf) {
      const ternElse = findBinaryOp(ternIf.right, [' else ']);
      if (ternElse) {
        return pyTruth(evalExpr(ternElse.left, env))
          ? evalExpr(ternIf.left, env)
          : evalExpr(ternElse.right, env);
      }
    }

    // Boolean or
    const orOp = findBinaryOp(expr, [' or ']);
    if (orOp) {
      const l = evalExpr(orOp.left, env);
      return pyTruth(l) ? l : evalExpr(orOp.right, env);
    }

    // Boolean and
    const andOp = findBinaryOp(expr, [' and ']);
    if (andOp) {
      const l = evalExpr(andOp.left, env);
      return pyTruth(l) ? evalExpr(andOp.right, env) : l;
    }

    // Unary not
    if (expr.startsWith('not ')) {
      return !pyTruth(evalExpr(expr.slice(4), env));
    }

    // Comparisons
    const cmpOp = findBinaryOp(expr, [' not in ', ' in ', '==', '!=', '<=', '>=', '<', '>']);
    if (cmpOp) {
      const l = evalExpr(cmpOp.left, env);
      const r = evalExpr(cmpOp.right, env);
      switch (cmpOp.op) {
        case '==': return JSON.stringify(l) === JSON.stringify(r);
        case '!=': return JSON.stringify(l) !== JSON.stringify(r);
        case '<': return (l as number) < (r as number);
        case '<=': return (l as number) <= (r as number);
        case '>': return (l as number) > (r as number);
        case '>=': return (l as number) >= (r as number);
        case 'in': {
          if (typeof r === 'string') return r.includes(String(l));
          if (Array.isArray(r)) return r.some((x) => JSON.stringify(x) === JSON.stringify(l));
          if (isPySet(r)) return r.values.has(l);
          if (r && typeof r === 'object') return String(l) in (r as Record<string, unknown>);
          return false;
        }
        case 'not in': {
          if (typeof r === 'string') return !r.includes(String(l));
          if (Array.isArray(r)) return !r.some((x) => JSON.stringify(x) === JSON.stringify(l));
          if (isPySet(r)) return !r.values.has(l);
          if (r && typeof r === 'object') return !(String(l) in (r as Record<string, unknown>));
          return true;
        }
      }
    }

    // Additive
    const addOp = findBinaryOp(expr, ['+', '-']);
    if (addOp) {
      const l = evalExpr(addOp.left, env);
      const r = evalExpr(addOp.right, env);
      if (addOp.op === '+') {
        if (typeof l === 'string' && typeof r === 'string') return l + r;
        if (Array.isArray(l) && Array.isArray(r)) return [...l, ...r];
        return Number(l) + Number(r);
      }
      return Number(l) - Number(r);
    }

    // Multiplicative
    const mulOp = findBinaryOp(expr, ['//', '*', '/', '%']);
    if (mulOp) {
      const l = evalExpr(mulOp.left, env);
      const r = evalExpr(mulOp.right, env);
      if (mulOp.op === '*') {
        if (typeof l === 'string') return l.repeat(Math.max(0, Number(r)));
        if (Array.isArray(l)) return Array.from({ length: Math.max(0, Number(r)) }).flatMap(() => l);
        return Number(l) * Number(r);
      }
      if (mulOp.op === '/') {
        if (Number(r) === 0) throw new PyError('ZeroDivisionError', 'division by zero');
        return Number(l) / Number(r);
      }
      if (mulOp.op === '//') {
        if (Number(r) === 0) throw new PyError('ZeroDivisionError', 'integer division or modulo by zero');
        return Math.floor(Number(l) / Number(r));
      }
      if (mulOp.op === '%') {
        if (Number(r) === 0) throw new PyError('ZeroDivisionError', 'integer division or modulo by zero');
        return ((Number(l) % Number(r)) + Number(r)) % Number(r);
      }
    }

    // Power
    const powOp = findBinaryOp(expr, ['**']);
    if (powOp) {
      return Math.pow(Number(evalExpr(powOp.left, env)), Number(evalExpr(powOp.right, env)));
    }

    // Unary minus/plus
    if (expr.startsWith('-')) return -Number(evalExpr(expr.slice(1), env));
    if (expr.startsWith('+')) return +Number(evalExpr(expr.slice(1), env));

    // Parenthesized expression or tuple literal
    if (isWrapped(expr, '(', ')')) {
      const inner = expr.slice(1, -1).trim();
      if (!inner) return [];
      const items = splitTopLevel(inner, ',');
      if (items.length > 1) return items.filter((p) => p.trim() !== '').map((p) => evalExpr(p, env));
      return evalExpr(inner, env);
    }

    // f-string
    if ((expr.startsWith('f"') && expr.endsWith('"')) || (expr.startsWith("f'") && expr.endsWith("'"))) {
      return evalFString(expr.slice(2, -1), env);
    }

    // String literal
    if (isStringLiteral(expr)) {
      return unescapeStr(expr.slice(1, -1));
    }

    // Numbers
    if (/^\d+(\.\d+)?$/.test(expr)) {
      return expr.includes('.') ? parseFloat(expr) : parseInt(expr, 10);
    }

    // Constants
    if (expr === 'True') return true;
    if (expr === 'False') return false;
    if (expr === 'None') return null;

    // List literal or list comprehension
    if (isWrapped(expr, '[', ']')) {
      const inner = expr.slice(1, -1).trim();
      if (!inner) return [];
      const forMatch = findBinaryOp(inner, [' for ']);
      if (forMatch) {
        const valueExpr = forMatch.left;
        const inSplit = findBinaryOp(forMatch.right, [' in ']);
        if (!inSplit) throw new PyError('SyntaxError', 'invalid list comprehension');
        const varNames = inSplit.left.split(',').map((s) => s.trim());
        const afterIn = inSplit.right;
        const ifSplit = findBinaryOp(afterIn, [' if ']);
        const iterExpr = ifSplit ? ifSplit.left : afterIn;
        const condExpr = ifSplit ? ifSplit.right : null;
        const seq = toIterable(evalExpr(iterExpr, env));
        const out: PyVal[] = [];
        for (const item of seq) {
          tick();
          const scope = new Env(env);
          if (varNames.length === 1) scope.set(varNames[0], item);
          else {
            const tuple = toIterable(item);
            varNames.forEach((n, idx) => scope.set(n, tuple[idx]));
          }
          if (!condExpr || pyTruth(evalExpr(condExpr, scope))) {
            out.push(evalExpr(valueExpr, scope));
          }
        }
        return out;
      }
      return splitTopLevel(inner, ',')
        .filter((p) => p.trim() !== '')
        .map((p) => evalExpr(p, env));
    }

    // Dict or set literal
    if (isWrapped(expr, '{', '}')) {
      const inner = expr.slice(1, -1).trim();
      if (!inner) return {};
      const parts = splitTopLevel(inner, ',').filter((p) => p.trim() !== '');
      const hasColon = findMatchingColonOutsideStrings(parts[0]) !== -1;
      if (hasColon) {
        const obj: Record<string, PyVal> = {};
        for (const p of parts) {
          const ci = findMatchingColonOutsideStrings(p);
          if (ci === -1) throw new PyError('SyntaxError', 'invalid dictionary literal');
          const k = String(evalExpr(p.slice(0, ci).trim(), env));
          obj[k] = evalExpr(p.slice(ci + 1).trim(), env);
        }
        return obj;
      }
      return { __pySet: true, values: new Set(parts.map((p) => evalExpr(p, env))) } satisfies PySet;
    }

    // Postfix parsing: calls, indexing, attributes
    const postfix = splitPostfix(expr);
    if (postfix) {
      const targetVal = evalExpr(postfix.base, env);
      if (postfix.kind === 'attr') {
        return getAttr(targetVal, postfix.payload);
      }
      if (postfix.kind === 'index') {
        if (findMatchingColonOutsideStrings(postfix.payload) !== -1) {
          return applySlice(targetVal, postfix.payload, env);
        }
        const key = evalExpr(postfix.payload, env);
        if (typeof targetVal === 'string') {
          const idx = Number(key);
          const pos = idx < 0 ? targetVal.length + idx : idx;
          if (pos < 0 || pos >= targetVal.length) throw new PyError('IndexError', 'string index out of range');
          return targetVal[pos];
        }
        if (Array.isArray(targetVal)) {
          const idx = Number(key);
          const pos = idx < 0 ? targetVal.length + idx : idx;
          if (pos < 0 || pos >= targetVal.length) throw new PyError('IndexError', 'list index out of range');
          return targetVal[pos];
        }
        if (targetVal && typeof targetVal === 'object') {
          const rec = targetVal as Record<string, PyVal>;
          const k = String(key);
          if (!(k in rec)) throw new PyError('KeyError', `'${k}'`);
          return rec[k];
        }
        throw new PyError('TypeError', 'object is not subscriptable');
      }
      if (postfix.kind === 'call') {
        const argParts = postfix.payload.trim() ? splitTopLevel(postfix.payload, ',') : [];
        const args: PyVal[] = [];
        const kwargs: Record<string, PyVal> = {};
        for (const p of argParts) {
          if (!p.trim()) continue;
          const kw = findAssignment(p);
          if (kw && kw.op === '=' && /^[A-Za-z_]\w*$/.test(kw.lhs)) {
            kwargs[kw.lhs] = evalExpr(kw.rhs, env);
          } else {
            args.push(evalExpr(p, env));
          }
        }
        return callValue(targetVal, args, kwargs);
      }
    }

    // Identifier
    if (/^[A-Za-z_]\w*$/.test(expr)) {
      return env.get(expr);
    }

    throw new PyError('SyntaxError', `Could not parse expression: ${expr}`);
  }

  function splitPostfix(expr: string): { base: string; kind: 'call' | 'index' | 'attr'; payload: string } | null {
    const last = expr[expr.length - 1];
    if (last === ')' || last === ']') {
      const open = last === ')' ? '(' : '[';
      let depth = 0;
      let q: string | null = null;
      for (let i = expr.length - 1; i >= 0; i--) {
        const ch = expr[i];
        // Simple backward match assuming valid strings
        if (ch === "'" || ch === '"') {
          if (!q) q = ch;
          else if (q === ch && expr[i - 1] !== '\\') q = null;
          continue;
        }
        if (q) continue;
        if (ch === last) depth++;
        else if (ch === open) {
          depth--;
          if (depth === 0) {
            if (i === 0) return null;
            return {
              base: expr.slice(0, i).trim(),
              kind: last === ')' ? 'call' : 'index',
              payload: expr.slice(i + 1, -1),
            };
          }
        }
      }
    }

    // Attribute access at top level
    let depth = 0;
    let q: string | null = null;
    let lastDot = -1;
    for (let i = 0; i < expr.length; i++) {
      const ch = expr[i];
      if (q) {
        if (ch === '\\') { i++; continue; }
        if (ch === q) q = null;
        continue;
      }
      if (ch === '"' || ch === "'") q = ch;
      else if (ch === '(' || ch === '[' || ch === '{') depth++;
      else if (ch === ')' || ch === ']' || ch === '}') depth--;
      else if (ch === '.' && depth === 0) {
        if (/^[A-Za-z_]\w*$/.test(expr.slice(i + 1))) {
          lastDot = i;
        }
      }
    }
    if (lastDot > 0) {
      return {
        base: expr.slice(0, lastDot).trim(),
        kind: 'attr',
        payload: expr.slice(lastDot + 1),
      };
    }

    return null;
  }

  function execBlock(stmts: Stmt[], env: Env): void {
    for (const stmt of stmts) {
      tick();
      switch (stmt.type) {
        case 'pass':
          break;
        case 'break':
          throw new BreakSignal();
        case 'continue':
          throw new ContinueSignal();
        case 'return':
          throw new ReturnSignal(stmt.expr ? evalExpr(stmt.expr, env) : null);
        case 'raise': {
          const val = evalExpr(stmt.expr, env);
          throw val instanceof Error ? val : new PyError('Exception', pyStr(val));
        }
        case 'expr':
          evalExpr(stmt.expr, env);
          break;
        case 'assign': {
          const val = evalExpr(stmt.expr, env);
          if (stmt.op === '=') {
            const targets = stmt.target.split(',').map((t) => t.trim());
            if (targets.length > 1) {
              const items = toIterable(val);
              targets.forEach((t, idx) => env.set(t, items[idx]));
            } else {
              env.set(stmt.target, val);
            }
          } else {
            const cur = env.get(stmt.target);
            if (stmt.op === '+=') {
              env.set(stmt.target, typeof cur === 'string' || typeof val === 'string' ? `${cur}${val}` : Array.isArray(cur) && Array.isArray(val) ? [...cur, ...val] : Number(cur) + Number(val));
            } else if (stmt.op === '-=') env.set(stmt.target, Number(cur) - Number(val));
            else if (stmt.op === '*=') env.set(stmt.target, Number(cur) * Number(val));
            else if (stmt.op === '/=') env.set(stmt.target, Number(cur) / Number(val));
          }
          break;
        }
        case 'attr_assign': {
          const obj = evalExpr(stmt.obj, env);
          const val = evalExpr(stmt.expr, env);
          if (isPyInstance(obj)) obj.attrs.set(stmt.attr, val);
          else throw new PyError('AttributeError', 'Cannot assign attribute on this object');
          break;
        }
        case 'index_assign': {
          const obj = evalExpr(stmt.obj, env);
          const idx = evalExpr(stmt.idx, env);
          const val = evalExpr(stmt.expr, env);
          if (Array.isArray(obj)) obj[Number(idx)] = val;
          else if (obj && typeof obj === 'object') (obj as Record<string, PyVal>)[String(idx)] = val;
          else throw new PyError('TypeError', 'object does not support item assignment');
          break;
        }
        case 'if': {
          let ran = false;
          for (const br of stmt.branches) {
            if (pyTruth(evalExpr(br.cond, env))) {
              execBlock(br.body, env);
              ran = true;
              break;
            }
          }
          if (!ran) execBlock(stmt.elseBody, env);
          break;
        }
        case 'for': {
          const items = toIterable(evalExpr(stmt.iterExpr, env));
          for (const item of items) {
            tick();
            if (stmt.targets.length === 1) env.set(stmt.targets[0], item);
            else {
              const unpacked = toIterable(item);
              stmt.targets.forEach((t, idx) => env.set(t, unpacked[idx]));
            }
            try {
              execBlock(stmt.body, env);
            } catch (sig) {
              if (sig instanceof BreakSignal) break;
              if (sig instanceof ContinueSignal) continue;
              throw sig;
            }
          }
          break;
        }
        case 'while': {
          while (pyTruth(evalExpr(stmt.cond, env))) {
            tick();
            try {
              execBlock(stmt.body, env);
            } catch (sig) {
              if (sig instanceof BreakSignal) break;
              if (sig instanceof ContinueSignal) continue;
              throw sig;
            }
          }
          break;
        }
        case 'def': {
          const fn: PyFunc = {
            __pyFunc: true,
            name: stmt.name,
            params: parseParams(stmt.params, env),
            body: stmt.body,
            closure: env,
          };
          env.set(stmt.name, fn);
          break;
        }
        case 'class': {
          const methods = new Map<string, PyFunc>();
          for (const child of stmt.body) {
            if (child.type === 'def') {
              methods.set(child.name, {
                __pyFunc: true,
                name: child.name,
                params: parseParams(child.params, env),
                body: child.body,
                closure: env,
              });
            }
          }
          env.set(stmt.name, { __pyClass: true, name: stmt.name, methods } satisfies PyClass);
          break;
        }
        case 'try': {
          try {
            execBlock(stmt.body, env);
          } catch (err) {
            if (err instanceof ReturnSignal || err instanceof BreakSignal || err instanceof ContinueSignal) throw err;
            const pyErr = err instanceof PyError ? err : new PyError('Exception', String(err));
            let handled = false;
            for (const h of stmt.handlers) {
              if (!h.excType || h.excType === 'Exception' || h.excType === pyErr.pyType) {
                if (h.varName) env.set(h.varName, pyErr.message);
                execBlock(h.body, env);
                handled = true;
                break;
              }
            }
            if (!handled) throw err;
          } finally {
            if (stmt.finallyBody.length) execBlock(stmt.finallyBody, env);
          }
          break;
        }
      }
    }
  }

  // Built-in functions
  const global = new Env();
  global.set('print', (...args: unknown[]) => {
    let sep = ' ';
    const clean = [...args];
    const last = clean[clean.length - 1];
    if (last && typeof last === 'object' && '__kwargs' in (last as Record<string, unknown>)) {
      const kw = (clean.pop() as { __kwargs: Record<string, PyVal> }).__kwargs;
      if ('sep' in kw) sep = String(kw.sep);
    }
    stdout.push(clean.map(pyStr).join(sep));
    return null;
  });
  global.set('len', (x: unknown) => {
    if (typeof x === 'string' || Array.isArray(x)) return x.length;
    if (isPySet(x)) return x.values.size;
    if (x && typeof x === 'object') return Object.keys(x).length;
    throw new PyError('TypeError', 'object has no len()');
  });
  global.set('range', (a: unknown, b?: unknown, step?: unknown) => {
    const startN = b === undefined ? 0 : Number(a);
    const stopN = b === undefined ? Number(a) : Number(b);
    const st = step === undefined ? 1 : Number(step);
    const out: number[] = [];
    if (st > 0) for (let i = startN; i < stopN; i += st) out.push(i);
    else if (st < 0) for (let i = startN; i > stopN; i += st) out.push(i);
    return out;
  });
  global.set('enumerate', (seq: unknown, startN = 0) =>
    toIterable(seq).map((item, idx) => [Number(startN) + idx, item])
  );
  global.set('zip', (...seqs: unknown[]) => {
    const arrs = seqs.map(toIterable);
    const minLen = Math.min(...arrs.map((a) => a.length));
    return Array.from({ length: minLen }, (_, i) => arrs.map((a) => a[i]));
  });
  global.set('sum', (seq: unknown, startN = 0) =>
    toIterable(seq).reduce<number>((acc, x) => acc + Number(x), Number(startN))
  );
  global.set('min', (...args: unknown[]) => {
    const items = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
    return Math.min(...items.map(Number));
  });
  global.set('max', (...args: unknown[]) => {
    const items = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
    return Math.max(...items.map(Number));
  });
  global.set('abs', (x: unknown) => Math.abs(Number(x)));
  global.set('round', (x: unknown, d?: unknown) => {
    const factor = d === undefined ? 1 : Math.pow(10, Number(d));
    return Math.round(Number(x) * factor) / factor;
  });
  global.set('int', (x: unknown) => {
    const n = parseInt(String(x), 10);
    if (Number.isNaN(n)) throw new PyError('ValueError', `invalid literal for int(): '${x}'`);
    return n;
  });
  global.set('float', (x: unknown) => {
    const n = parseFloat(String(x));
    if (Number.isNaN(n)) throw new PyError('ValueError', `could not convert string to float: '${x}'`);
    return n;
  });
  global.set('str', (x: unknown) => pyStr(x));
  global.set('bool', (x: unknown) => pyTruth(x));
  global.set('list', (x: unknown = []) => [...toIterable(x)]);
  global.set('set', (x: unknown = []) => ({ __pySet: true, values: new Set(toIterable(x)) } satisfies PySet));
  global.set('sorted', (...args: unknown[]) => {
    let reverse = false;
    let keyFn: PyVal = null;
    const clean = [...args];
    const last = clean[clean.length - 1];
    if (last && typeof last === 'object' && '__kwargs' in (last as Record<string, unknown>)) {
      const kw = (clean.pop() as { __kwargs: Record<string, PyVal> }).__kwargs;
      if ('reverse' in kw) reverse = Boolean(kw.reverse);
      if ('key' in kw) keyFn = kw.key;
    }
    const items = [...toIterable(clean[0])];
    return items.sort((a, b) => {
      const ka = keyFn ? callValue(keyFn, [a], {}) : a;
      const kb = keyFn ? callValue(keyFn, [b], {}) : b;
      const cmp = (ka as number) < (kb as number) ? -1 : (ka as number) > (kb as number) ? 1 : 0;
      return reverse ? -cmp : cmp;
    });
  });
  global.set('map', (fn: unknown, seq: unknown) => toIterable(seq).map((item) => callValue(fn, [item], {})));
  global.set('filter', (fn: unknown, seq: unknown) => toIterable(seq).filter((item) => pyTruth(callValue(fn, [item], {}))));
  global.set('any', (seq: unknown) => toIterable(seq).some(pyTruth));
  global.set('all', (seq: unknown) => toIterable(seq).every(pyTruth));
  global.set('type', (x: unknown) => {
    if (x === null) return "<class 'NoneType'>";
    if (typeof x === 'boolean') return "<class 'bool'>";
    if (typeof x === 'number') return Number.isInteger(x) ? "<class 'int'>" : "<class 'float'>";
    if (typeof x === 'string') return "<class 'str'>";
    if (Array.isArray(x)) return "<class 'list'>";
    if (isPySet(x)) return "<class 'set'>";
    if (isPyInstance(x)) return `<class '${x.klass.name}'>`;
    return "<class 'dict'>";
  });
  global.set('ValueError', (msg = '') => new PyError('ValueError', String(msg)));
  global.set('Exception', (msg = '') => new PyError('Exception', String(msg)));

  try {
    const logical = joinMultilineStatements(code.split('\n'));
    const { stmts } = parseBlock(logical, 0, 0);
    execBlock(stmts, global);
    return {
      ok: true,
      stdout,
      durationMs: Math.max(0.1, Number((performance.now() - start).toFixed(1))),
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    let hint: string | undefined;
    if (msg.includes('IndentationError')) hint = 'Python uses 4 spaces of indentation to group code inside if, for, def, and class blocks.';
    else if (msg.includes('NameError')) hint = 'Check variable spelling and make sure you assigned it before using it.';
    else if (msg.includes('ZeroDivisionError')) hint = 'You divided by zero — guard the denominator with an if check or try/except.';
    else if (msg.includes('SyntaxError')) hint = 'Check for missing colons (:), mismatched quotes, or unclosed parentheses.';
    return {
      ok: false,
      stdout,
      error: msg,
      hint,
      durationMs: Math.max(0.1, Number((performance.now() - start).toFixed(1))),
    };
  }
}
