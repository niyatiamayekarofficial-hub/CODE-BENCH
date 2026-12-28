import type { RunOutput } from './types';

function formatJsVal(val: unknown): string {
  if (val === undefined) return 'undefined';
  if (val === null) return 'null';
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (typeof val === 'function') return `[Function: ${val.name || 'anonymous'}]`;
  if (val instanceof Error) return `${val.name}: ${val.message}`;
  try {
    return JSON.stringify(val, null, 2);
  } catch {
    return String(val);
  }
}

export const INITIAL_VIRTUAL_FILES: Record<string, string> = {
  '/app/package.json': JSON.stringify(
    {
      name: 'bookshop-api',
      version: '1.0.0',
      main: 'server.js',
    },
    null,
    2
  ),
  '/app/notes.txt': 'Welcome to the Node.js virtual workspace.\nUse fs.readFileSync or fs.promises.readFile to inspect files.',
  '/app/data/books.json': JSON.stringify(
    [
      { id: 1, title: 'Kindred', author: 'Octavia E. Butler', price: 15.99 },
      { id: 2, title: 'Americanah', author: 'Chimamanda Ngozi Adichie', price: 18.0 },
      { id: 3, title: 'Invisible Cities', author: 'Italo Calvino', price: 14.5 },
    ],
    null,
    2
  ),
};

export interface SimulatedHttpResponse {
  status: number;
  headers: Record<string, string>;
  body: string;
}

export interface NodeServerHandle {
  dispatch: (method: string, urlPath: string, body?: string) => SimulatedHttpResponse;
}

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

function buildPathModule() {
  const normSegments = (parts: string[]) => {
    const joined = parts.join('/').replace(/\\/g, '/');
    const isAbs = joined.startsWith('/');
    const stack: string[] = [];
    for (const seg of joined.split('/')) {
      if (!seg || seg === '.') continue;
      if (seg === '..') stack.pop();
      else stack.push(seg);
    }
    return (isAbs ? '/' : '') + stack.join('/');
  };
  return {
    sep: '/',
    join: (...parts: string[]) => normSegments(parts.filter(Boolean)),
    resolve: (...parts: string[]) => {
      const joined = normSegments(parts.filter(Boolean));
      return joined.startsWith('/') ? joined : normSegments(['/app', joined]);
    },
    basename: (p: string, ext?: string) => {
      const base = p.split('/').filter(Boolean).pop() || '';
      return ext && base.endsWith(ext) ? base.slice(0, -ext.length) : base;
    },
    dirname: (p: string) => {
      const parts = p.split('/');
      parts.pop();
      const d = parts.join('/');
      return d || '/';
    },
    extname: (p: string) => {
      const base = p.split('/').pop() || '';
      const dot = base.lastIndexOf('.');
      return dot <= 0 ? '' : base.slice(dot);
    },
  };
}

class VirtualEventEmitter {
  private listeners = new Map<string, ((...args: unknown[]) => void)[]>();
  on(event: string, fn: (...args: unknown[]) => void) {
    const list = this.listeners.get(event) || [];
    list.push(fn);
    this.listeners.set(event, list);
    return this;
  }
  once(event: string, fn: (...args: unknown[]) => void) {
    const wrapper = (...args: unknown[]) => {
      this.off(event, wrapper);
      fn(...args);
    };
    return this.on(event, wrapper);
  }
  off(event: string, fn: (...args: unknown[]) => void) {
    const list = this.listeners.get(event) || [];
    this.listeners.set(event, list.filter((item) => item !== fn));
    return this;
  }
  emit(event: string, ...args: unknown[]) {
    const list = [...(this.listeners.get(event) || [])];
    for (const fn of list) fn(...args);
    return list.length > 0;
  }
  listenerCount(event: string) {
    return (this.listeners.get(event) || []).length;
  }
}

export async function runJavaScript(code: string): Promise<RunOutput> {
  const start = performance.now();
  const stdout: string[] = [];

  const mockConsole = {
    log: (...args: unknown[]) => stdout.push(args.map(formatJsVal).join(' ')),
    info: (...args: unknown[]) => stdout.push(args.map(formatJsVal).join(' ')),
    warn: (...args: unknown[]) => stdout.push(`[warn] ${args.map(formatJsVal).join(' ')}`),
    error: (...args: unknown[]) => stdout.push(`[error] ${args.map(formatJsVal).join(' ')}`),
  };

  try {
    const fn = new AsyncFunction('console', code);
    await fn(mockConsole);
    return {
      ok: true,
      stdout,
      durationMs: Math.max(0.1, Number((performance.now() - start).toFixed(1))),
    };
  } catch (err) {
    const raw = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    let hint: string | undefined;
    if (raw.includes('is not defined')) hint = 'Check variable spelling or declare it with const/let before using it.';
    else if (raw.includes('Assignment to constant')) hint = 'You tried to reassign a const variable — switch it to let if its value changes.';
    else if (raw.includes('SyntaxError')) hint = 'Look for a missing brace }, parenthesis ), or comma.';
    return {
      ok: false,
      stdout,
      error: raw,
      hint,
      durationMs: Math.max(0.1, Number((performance.now() - start).toFixed(1))),
    };
  }
}

export async function runNodeJs(
  code: string,
  initialFiles: Record<string, string> = INITIAL_VIRTUAL_FILES
): Promise<RunOutput & { server?: NodeServerHandle }> {
  const start = performance.now();
  const stdout: string[] = [];
  const files: Record<string, string> = { ...initialFiles };
  const pathMod = buildPathModule();
  let capturedServer: NodeServerHandle | undefined;

  const resolveFile = (p: string) => (p.startsWith('/') ? pathMod.resolve(p) : pathMod.resolve('/app', p));

  const fsMod = {
    readFileSync: (p: string) => {
      const target = resolveFile(p);
      if (!(target in files)) throw new Error(`ENOENT: no such file '${target}'`);
      return files[target];
    },
    writeFileSync: (p: string, data: string) => {
      files[resolveFile(p)] = String(data);
    },
    appendFileSync: (p: string, data: string) => {
      const target = resolveFile(p);
      files[target] = (files[target] || '') + String(data);
    },
    existsSync: (p: string) => resolveFile(p) in files,
    unlinkSync: (p: string) => {
      const target = resolveFile(p);
      if (!(target in files)) throw new Error(`ENOENT: no such file '${target}'`);
      delete files[target];
    },
    readdirSync: (dir = '/app') => {
      const prefix = resolveFile(dir).replace(/\/$/, '') + '/';
      const names = new Set<string>();
      for (const fp of Object.keys(files)) {
        if (fp.startsWith(prefix)) {
          names.add(fp.slice(prefix.length).split('/')[0]);
        }
      }
      return Array.from(names).sort();
    },
    promises: {
      readFile: async (p: string) => fsMod.readFileSync(p),
      writeFile: async (p: string, data: string) => fsMod.writeFileSync(p, data),
      readdir: async (dir = '/app') => fsMod.readdirSync(dir),
      unlink: async (p: string) => fsMod.unlinkSync(p),
    },
  };

  const httpMod = {
    createServer: (
      handler: (
        req: { method: string; url: string; headers: Record<string, string>; body?: string },
        res: {
          statusCode: number;
          writeHead: (code: number, headers?: Record<string, string>) => void;
          setHeader: (k: string, v: string) => void;
          end: (chunk?: string) => void;
        }
      ) => void
    ) => {
      capturedServer = {
        dispatch: (method: string, urlPath: string, body = '') => {
          let status = 200;
          const headers: Record<string, string> = { 'content-type': 'text/plain' };
          let resBody = '';
          const req = {
            method: method.toUpperCase(),
            url: urlPath,
            headers: { 'content-type': 'application/json' },
            body,
          };
          const res = {
            get statusCode() {
              return status;
            },
            set statusCode(val: number) {
              status = val;
            },
            writeHead: (code: number, hdrs?: Record<string, string>) => {
              status = code;
              if (hdrs) {
                for (const [k, v] of Object.entries(hdrs)) headers[k.toLowerCase()] = v;
              }
            },
            setHeader: (k: string, v: string) => {
              headers[k.toLowerCase()] = v;
            },
            end: (chunk = '') => {
              resBody = String(chunk);
            },
          };
          handler(req, res);
          return { status, headers, body: resBody };
        },
      };

      return {
        listen: (port: number, cb?: () => void) => {
          stdout.push(`HTTP server listening on http://localhost:${port}`);
          cb?.();
        },
        dispatch: capturedServer.dispatch,
      };
    },
  };

  const virtualProcess = {
    version: 'v22.14.0',
    platform: 'browser-sandbox',
    argv: ['node', '/app/server.js'],
    env: { NODE_ENV: 'development', PORT: '3000' },
    cwd: () => '/app',
  };

  const modules: Record<string, unknown> = {
    fs: fsMod,
    'node:fs': fsMod,
    'fs/promises': fsMod.promises,
    'node:fs/promises': fsMod.promises,
    path: pathMod,
    'node:path': pathMod,
    events: { EventEmitter: VirtualEventEmitter },
    'node:events': { EventEmitter: VirtualEventEmitter },
    http: httpMod,
    'node:http': httpMod,
  };

  const virtualRequire = (modName: string) => {
    if (modName in modules) return modules[modName];
    throw new Error(`Cannot find module '${modName}'. Available built-ins: fs, fs/promises, path, events, http.`);
  };

  const mockConsole = {
    log: (...args: unknown[]) => stdout.push(args.map(formatJsVal).join(' ')),
    info: (...args: unknown[]) => stdout.push(args.map(formatJsVal).join(' ')),
    warn: (...args: unknown[]) => stdout.push(`[warn] ${args.map(formatJsVal).join(' ')}`),
    error: (...args: unknown[]) => stdout.push(`[error] ${args.map(formatJsVal).join(' ')}`),
  };

  try {
    const fn = new AsyncFunction('console', 'require', 'process', '__dirname', '__filename', code);
    await fn(mockConsole, virtualRequire, virtualProcess, '/app', '/app/server.js');
    return {
      ok: true,
      stdout,
      durationMs: Math.max(0.1, Number((performance.now() - start).toFixed(1))),
      httpRoutesAvailable: Boolean(capturedServer),
      virtualFiles: files,
      server: capturedServer,
    };
  } catch (err) {
    const raw = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    let hint: string | undefined;
    if (raw.includes('Cannot find module')) hint = "This sandbox includes Node's core modules: require('fs'), require('path'), require('events'), and require('http').";
    else if (raw.includes('ENOENT')) hint = 'Check the Files panel on the left to see exact paths (e.g. /app/notes.txt or /app/data/books.json).';
    return {
      ok: false,
      stdout,
      error: raw,
      hint,
      durationMs: Math.max(0.1, Number((performance.now() - start).toFixed(1))),
      virtualFiles: files,
    };
  }
}
