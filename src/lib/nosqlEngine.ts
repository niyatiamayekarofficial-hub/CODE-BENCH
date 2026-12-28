import type { RunOutput } from './types';

// Real in-memory MongoDB-style Document Database engine supporting:
// find, findOne, insertOne, insertMany, updateOne, updateMany, deleteOne, deleteMany,
// chained sort/limit/skip/count, query operators ($eq,$ne,$gt,$gte,$lt,$lte,$in,$nin,$and,$or,$exists,$regex,$size),
// update operators ($set,$inc,$push,$pull,$unset), and aggregate ($match,$group,$unwind,$sort,$limit,$project).

export type Doc = Record<string, unknown>;

export interface NoSqlCollections {
  [name: string]: Doc[];
}

export function createBookshopCollections(): NoSqlCollections {
  return {
    books: [
      { _id: 1, title: 'The Left Hand of Darkness', author: { name: 'Ursula K. Le Guin', country: 'USA' }, genre: 'Sci-Fi', price: 16.5, pages: 304, inStock: true, tags: ['classic', 'sci-fi', 'award'] },
      { _id: 2, title: 'A Wizard of Earthsea', author: { name: 'Ursula K. Le Guin', country: 'USA' }, genre: 'Fantasy', price: 13.99, pages: 205, inStock: true, tags: ['classic', 'fantasy'] },
      { _id: 3, title: 'Kafka on the Shore', author: { name: 'Haruki Murakami', country: 'Japan' }, genre: 'Fiction', price: 17.5, pages: 467, inStock: true, tags: ['surreal', 'fiction'] },
      { _id: 4, title: 'Norwegian Wood', author: { name: 'Haruki Murakami', country: 'Japan' }, genre: 'Fiction', price: 15.0, pages: 296, inStock: false, tags: ['fiction', 'coming-of-age'] },
      { _id: 5, title: 'Americanah', author: { name: 'Chimamanda Ngozi Adichie', country: 'Nigeria' }, genre: 'Fiction', price: 18.0, pages: 588, inStock: true, tags: ['fiction', 'contemporary'] },
      { _id: 6, title: 'Half of a Yellow Sun', author: { name: 'Chimamanda Ngozi Adichie', country: 'Nigeria' }, genre: 'Historical', price: 16.99, pages: 448, inStock: true, tags: ['historical', 'award'] },
      { _id: 7, title: 'Invisible Cities', author: { name: 'Italo Calvino', country: 'Italy' }, genre: 'Fiction', price: 14.5, pages: 165, inStock: true, tags: ['classic', 'fiction'] },
      { _id: 8, title: 'Kindred', author: { name: 'Octavia E. Butler', country: 'USA' }, genre: 'Sci-Fi', price: 15.99, pages: 287, inStock: true, tags: ['classic', 'sci-fi'] },
      { _id: 9, title: 'Parable of the Sower', author: { name: 'Octavia E. Butler', country: 'USA' }, genre: 'Sci-Fi', price: 17.99, pages: 345, inStock: false, tags: ['sci-fi', 'dystopian'] },
      { _id: 10, title: 'Stories of Your Life', author: { name: 'Ted Chiang', country: 'USA' }, genre: 'Sci-Fi', price: 16.0, pages: 304, inStock: true, tags: ['sci-fi', 'short-stories'] },
    ],
    customers: [
      { _id: 1, name: 'Maya Patel', city: 'Portland', tier: 'Member', joinedYear: 2022, favorites: ['Sci-Fi', 'Fiction'] },
      { _id: 2, name: 'Jonah Brooks', city: 'Seattle', tier: 'Plus', joinedYear: 2021, favorites: ['Fiction'] },
      { _id: 3, name: 'Linnea Holm', city: 'Chicago', tier: 'Member', joinedYear: 2023, favorites: ['Fantasy'] },
      { _id: 4, name: 'Mateo Ruiz', city: 'Austin', tier: 'Plus', joinedYear: 2020, favorites: ['Historical', 'Sci-Fi'] },
      { _id: 5, name: 'Chloe Martin', city: 'Boston', tier: 'Member', joinedYear: 2024, favorites: [] },
    ],
    orders: [
      { _id: 101, customer: 'Maya Patel', city: 'Portland', status: 'completed', total: 45.5, items: [{ title: 'The Left Hand of Darkness', qty: 1, genre: 'Sci-Fi' }, { title: 'Invisible Cities', qty: 2, genre: 'Fiction' }] },
      { _id: 102, customer: 'Jonah Brooks', city: 'Seattle', status: 'completed', total: 53.5, items: [{ title: 'Kafka on the Shore', qty: 1, genre: 'Fiction' }, { title: 'Americanah', qty: 2, genre: 'Fiction' }] },
      { _id: 103, customer: 'Linnea Holm', city: 'Chicago', status: 'completed', total: 13.99, items: [{ title: 'A Wizard of Earthsea', qty: 1, genre: 'Fantasy' }] },
      { _id: 104, customer: 'Mateo Ruiz', city: 'Austin', status: 'completed', total: 32.49, items: [{ title: 'Kindred', qty: 1, genre: 'Sci-Fi' }, { title: 'The Left Hand of Darkness', qty: 1, genre: 'Sci-Fi' }] },
      { _id: 105, customer: 'Jonah Brooks', city: 'Seattle', status: 'pending', total: 16.0, items: [{ title: 'Stories of Your Life', qty: 1, genre: 'Sci-Fi' }] },
      { _id: 106, customer: 'Linnea Holm', city: 'Chicago', status: 'cancelled', total: 15.0, items: [{ title: 'Norwegian Wood', qty: 1, genre: 'Fiction' }] },
    ],
  };
}

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v));
}

function getPath(obj: Doc, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc === null || acc === undefined) return undefined;
    if (Array.isArray(acc)) return acc.map((item) => (item && typeof item === 'object' ? (item as Doc)[key] : undefined));
    if (typeof acc === 'object') return (acc as Doc)[key];
    return undefined;
  }, obj);
}

function setPath(obj: Doc, path: string, value: unknown) {
  const keys = path.split('.');
  let cur: Doc = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    if (!cur[keys[i]] || typeof cur[keys[i]] !== 'object') cur[keys[i]] = {};
    cur = cur[keys[i]] as Doc;
  }
  cur[keys[keys.length - 1]] = value;
}

function unsetPath(obj: Doc, path: string) {
  const keys = path.split('.');
  let cur: Doc = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    if (!cur[keys[i]] || typeof cur[keys[i]] !== 'object') return;
    cur = cur[keys[i]] as Doc;
  }
  delete cur[keys[keys.length - 1]];
}

function matchValue(actual: unknown, cond: unknown): boolean {
  if (cond && typeof cond === 'object' && !Array.isArray(cond) && !(cond instanceof RegExp)) {
    const ops = cond as Record<string, unknown>;
    for (const [op, target] of Object.entries(ops)) {
      switch (op) {
        case '$eq':
          if (actual !== target) return false;
          break;
        case '$ne':
          if (actual === target) return false;
          break;
        case '$gt':
          if (!(Number(actual) > Number(target))) return false;
          break;
        case '$gte':
          if (!(Number(actual) >= Number(target))) return false;
          break;
        case '$lt':
          if (!(Number(actual) < Number(target))) return false;
          break;
        case '$lte':
          if (!(Number(actual) <= Number(target))) return false;
          break;
        case '$in':
          if (Array.isArray(actual)) {
            if (!actual.some((el) => (target as unknown[]).includes(el))) return false;
          } else if (!(target as unknown[]).includes(actual)) return false;
          break;
        case '$nin':
          if ((target as unknown[]).includes(actual)) return false;
          break;
        case '$exists':
          if (Boolean(target) !== (actual !== undefined)) return false;
          break;
        case '$size':
          if (!Array.isArray(actual) || actual.length !== Number(target)) return false;
          break;
        case '$regex': {
          const re = target instanceof RegExp ? target : new RegExp(String(target), 'i');
          if (!re.test(String(actual ?? ''))) return false;
          break;
        }
        default:
          return false;
      }
    }
    return true;
  }
  if (Array.isArray(actual)) return actual.includes(cond);
  return actual === cond;
}

function matchesFilter(doc: Doc, filter: Doc = {}): boolean {
  for (const [key, val] of Object.entries(filter)) {
    if (key === '$and') {
      if (!(val as Doc[]).every((sub) => matchesFilter(doc, sub))) return false;
    } else if (key === '$or') {
      if (!(val as Doc[]).some((sub) => matchesFilter(doc, sub))) return false;
    } else {
      const actual = getPath(doc, key);
      if (!matchValue(actual, val)) return false;
    }
  }
  return true;
}

function applyProjection(doc: Doc, projection?: Doc): Doc {
  if (!projection || Object.keys(projection).length === 0) return doc;
  const includeKeys = Object.entries(projection).filter(([k, v]) => k !== '_id' && Boolean(v)).map(([k]) => k);
  const excludeKeys = Object.entries(projection).filter(([, v]) => !v).map(([k]) => k);

  if (includeKeys.length > 0) {
    const out: Doc = {};
    if (projection._id !== 0 && '_id' in doc) out._id = doc._id;
    for (const k of includeKeys) {
      const val = getPath(doc, k);
      if (val !== undefined) out[k] = val;
    }
    return out;
  }

  const out = clone(doc);
  for (const k of excludeKeys) unsetPath(out, k);
  return out;
}

function applyUpdate(doc: Doc, update: Doc) {
  if (update.$set) {
    for (const [k, v] of Object.entries(update.$set as Doc)) setPath(doc, k, clone(v));
  }
  if (update.$inc) {
    for (const [k, v] of Object.entries(update.$inc as Record<string, number>)) {
      setPath(doc, k, Number(getPath(doc, k) ?? 0) + Number(v));
    }
  }
  if (update.$push) {
    for (const [k, v] of Object.entries(update.$push as Doc)) {
      const arr = Array.isArray(getPath(doc, k)) ? (getPath(doc, k) as unknown[]) : [];
      arr.push(clone(v));
      setPath(doc, k, arr);
    }
  }
  if (update.$pull) {
    for (const [k, v] of Object.entries(update.$pull as Doc)) {
      const cur = getPath(doc, k);
      if (Array.isArray(cur)) setPath(doc, k, cur.filter((x) => x !== v));
    }
  }
  if (update.$unset) {
    for (const k of Object.keys(update.$unset as Doc)) unsetPath(doc, k);
  }
}

function evalExprValue(doc: Doc, expr: unknown): unknown {
  if (typeof expr === 'string' && expr.startsWith('$')) return getPath(doc, expr.slice(1));
  if (expr && typeof expr === 'object' && !Array.isArray(expr)) {
    const obj = expr as Doc;
    if ('$multiply' in obj) {
      const [a, b] = obj.$multiply as unknown[];
      return Number(evalExprValue(doc, a)) * Number(evalExprValue(doc, b));
    }
    if ('$round' in obj) {
      const [a, d] = obj.$round as unknown[];
      const f = Math.pow(10, Number(d ?? 0));
      return Math.round(Number(evalExprValue(doc, a)) * f) / f;
    }
  }
  return expr;
}

class Cursor {
  private docs: Doc[];
  private projection?: Doc;
  constructor(docs: Doc[], projection?: Doc) {
    this.docs = docs;
    this.projection = projection;
  }
  sort(spec: Record<string, 1 | -1>) {
    const entries = Object.entries(spec);
    this.docs = [...this.docs].sort((a, b) => {
      for (const [k, dir] of entries) {
        const av = getPath(a, k) as number | string;
        const bv = getPath(b, k) as number | string;
        if (av < bv) return -1 * dir;
        if (av > bv) return 1 * dir;
      }
      return 0;
    });
    return this;
  }
  skip(n: number) {
    this.docs = this.docs.slice(n);
    return this;
  }
  limit(n: number) {
    this.docs = this.docs.slice(0, n);
    return this;
  }
  project(spec: Doc) {
    this.projection = spec;
    return this;
  }
  count() {
    return this.docs.length;
  }
  toArray() {
    return this.docs.map((d) => applyProjection(d, this.projection));
  }
}

export function runNoSql(
  code: string,
  collections: NoSqlCollections
): RunOutput & { collections: NoSqlCollections } {
  const start = performance.now();
  const stdout: string[] = [];
  let lastDocuments: Doc[] | undefined;

  const makeCollectionApi = (name: string) => {
    if (!collections[name]) collections[name] = [];
    const list = () => collections[name];

    return {
      find: (filter: Doc = {}, projection?: Doc) =>
        new Cursor(clone(list().filter((d) => matchesFilter(d, filter))), projection),
      findOne: (filter: Doc = {}, projection?: Doc) => {
        const found = list().find((d) => matchesFilter(d, filter));
        return found ? applyProjection(clone(found), projection) : null;
      },
      countDocuments: (filter: Doc = {}) => list().filter((d) => matchesFilter(d, filter)).length,
      insertOne: (doc: Doc) => {
        const copy = clone(doc);
        if (!('_id' in copy)) {
          const maxId = list().reduce((m, d) => Math.max(m, Number(d._id) || 0), 0);
          copy._id = maxId + 1;
        }
        list().push(copy);
        const res = { acknowledged: true, insertedId: copy._id };
        lastDocuments = [res];
        return res;
      },
      insertMany: (docs: Doc[]) => {
        const ids: unknown[] = [];
        let maxId = list().reduce((m, d) => Math.max(m, Number(d._id) || 0), 0);
        for (const doc of docs) {
          const copy = clone(doc);
          if (!('_id' in copy)) copy._id = ++maxId;
          list().push(copy);
          ids.push(copy._id);
        }
        const res = { acknowledged: true, insertedCount: docs.length, insertedIds: ids };
        lastDocuments = [res];
        return res;
      },
      updateOne: (filter: Doc, update: Doc) => {
        const found = list().find((d) => matchesFilter(d, filter));
        if (!found) return { acknowledged: true, matchedCount: 0, modifiedCount: 0 };
        applyUpdate(found, update);
        const res = { acknowledged: true, matchedCount: 1, modifiedCount: 1 };
        lastDocuments = [res];
        return res;
      },
      updateMany: (filter: Doc, update: Doc) => {
        let count = 0;
        for (const d of list()) {
          if (matchesFilter(d, filter)) {
            applyUpdate(d, update);
            count++;
          }
        }
        const res = { acknowledged: true, matchedCount: count, modifiedCount: count };
        lastDocuments = [res];
        return res;
      },
      deleteOne: (filter: Doc) => {
        const idx = list().findIndex((d) => matchesFilter(d, filter));
        if (idx === -1) return { acknowledged: true, deletedCount: 0 };
        list().splice(idx, 1);
        const res = { acknowledged: true, deletedCount: 1 };
        lastDocuments = [res];
        return res;
      },
      deleteMany: (filter: Doc) => {
        const before = list().length;
        collections[name] = list().filter((d) => !matchesFilter(d, filter));
        const res = { acknowledged: true, deletedCount: before - collections[name].length };
        lastDocuments = [res];
        return res;
      },
      aggregate: (pipeline: Doc[]) => {
        let docs: Doc[] = clone(list());
        for (const stage of pipeline) {
          if (stage.$match) {
            docs = docs.filter((d) => matchesFilter(d, stage.$match as Doc));
          } else if (stage.$unwind) {
            const path = String(stage.$unwind).replace(/^\$/, '');
            const unwound: Doc[] = [];
            for (const d of docs) {
              const arr = getPath(d, path);
              if (Array.isArray(arr)) {
                for (const item of arr) {
                  const copy = clone(d);
                  setPath(copy, path, item);
                  unwound.push(copy);
                }
              }
            }
            docs = unwound;
          } else if (stage.$group) {
            const spec = stage.$group as Doc;
            const groups = new Map<string, Doc[]>();
            for (const d of docs) {
              const idVal = evalExprValue(d, spec._id);
              const key = JSON.stringify(idVal);
              const bucket = groups.get(key) || [];
              bucket.push(d);
              groups.set(key, bucket);
            }
            docs = Array.from(groups.entries()).map(([key, bucket]) => {
              const out: Doc = { _id: JSON.parse(key) };
              for (const [field, rule] of Object.entries(spec)) {
                if (field === '_id') continue;
                const r = rule as Doc;
                if ('$sum' in r) {
                  out[field] = Number(
                    bucket
                      .reduce((s, d) => s + Number(evalExprValue(d, r.$sum)), 0)
                      .toFixed(2)
                  );
                } else if ('$avg' in r) {
                  const avg =
                    bucket.reduce((s, d) => s + Number(evalExprValue(d, r.$avg)), 0) /
                    Math.max(1, bucket.length);
                  out[field] = Number(avg.toFixed(2));
                } else if ('$min' in r) {
                  out[field] = Math.min(...bucket.map((d) => Number(evalExprValue(d, r.$min))));
                } else if ('$max' in r) {
                  out[field] = Math.max(...bucket.map((d) => Number(evalExprValue(d, r.$max))));
                }
              }
              return out;
            });
          } else if (stage.$sort) {
            docs = new Cursor(docs).sort(stage.$sort as Record<string, 1 | -1>).toArray();
          } else if (stage.$limit) {
            docs = docs.slice(0, Number(stage.$limit));
          } else if (stage.$skip) {
            docs = docs.slice(Number(stage.$skip));
          } else if (stage.$project) {
            const proj = stage.$project as Doc;
            docs = docs.map((d) => {
              const out: Doc = {};
              if (proj._id !== 0 && '_id' in d) out._id = d._id;
              for (const [k, v] of Object.entries(proj)) {
                if (k === '_id') continue;
                if (v === 1 || v === true) out[k] = getPath(d, k);
                else if (v !== 0 && v !== false) out[k] = evalExprValue(d, v);
              }
              return out;
            });
          }
        }
        return docs;
      },
    };
  };

  const dbProxy = new Proxy(
    {},
    {
      get(_t, prop: string) {
        if (prop === 'getCollectionNames') return () => Object.keys(collections);
        return makeCollectionApi(String(prop));
      },
    }
  );

  const mockConsole = {
    log: (...args: unknown[]) => stdout.push(args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a, null, 2))).join(' ')),
  };

  try {
    const trimmed = code.trim().replace(/;\s*$/, '');
    if (!trimmed) {
      return { ok: false, stdout: [], error: 'Write a query before running.', durationMs: 0, collections };
    }
    // Evaluate statement sequence returning last expression value
    const lines = trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith('//'));
    const body =
      lines.length === 1
        ? `return (${lines[0]});`
        : `${lines.slice(0, -1).join(';\n')};\nreturn (${lines[lines.length - 1]});`;

    const fn = new Function('db', 'console', body);
    const val = fn(dbProxy, mockConsole);

    if (val instanceof Cursor) {
      lastDocuments = val.toArray();
    } else if (Array.isArray(val)) {
      lastDocuments = val;
    } else if (typeof val === 'number' || typeof val === 'boolean') {
      stdout.push(String(val));
      lastDocuments = [{ result: val }];
    } else if (val && typeof val === 'object') {
      lastDocuments = [val as Doc];
    } else if (val === null) {
      lastDocuments = [];
    }

    return {
      ok: true,
      stdout,
      documents: lastDocuments,
      durationMs: Math.max(0.1, Number((performance.now() - start).toFixed(1))),
      collections,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      stdout,
      error: msg,
      hint: 'Check your MongoDB syntax, matching braces { }, and quotes around operators like "$lt" or field paths like "author.country".',
      durationMs: Math.max(0.1, Number((performance.now() - start).toFixed(1))),
      collections,
    };
  }
}
