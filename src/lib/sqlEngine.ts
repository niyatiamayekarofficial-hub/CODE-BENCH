import initSqlJs, { Database, SqlJsStatic } from 'sql.js';
import { BOOKSHOP_SEED_SQL, TableSchema } from '../data/seedSql';
import type { LessonCheck } from '../data/lessons';

export type CellValue = string | number | null | Uint8Array;

export interface QueryResult {
  ok: boolean;
  columns: string[];
  values: (string | number | null)[][];
  rowsAffected: number;
  durationMs: number;
  message?: string;
  error?: string;
  hint?: string;
}

export interface GradeResult {
  passed: boolean;
  feedback: string;
  queryResult: QueryResult;
}

let sqlJsPromise: Promise<SqlJsStatic> | null = null;

async function getSqlJs(): Promise<SqlJsStatic> {
  if (!sqlJsPromise) {
    sqlJsPromise = initSqlJs({
      locateFile: (file: string) => `/${file}`,
    });
  }
  return sqlJsPromise;
}

export async function createSeededDatabase(): Promise<Database> {
  const SQL = await getSqlJs();
  const db = new SQL.Database();
  db.run(BOOKSHOP_SEED_SQL);
  return db;
}

function translateSqlError(raw: string): { error: string; hint?: string } {
  const lower = raw.toLowerCase();
  if (lower.includes('no such table')) {
    return {
      error: raw,
      hint: 'Check the table name spelling in the Schema panel (available: authors, books, customers, orders).',
    };
  }
  if (lower.includes('no such column')) {
    return {
      error: raw,
      hint: 'Double-check column spelling, and remember SQL strings use single quotes (\'text\'), not double quotes.',
    };
  }
  if (lower.includes('ambiguous column')) {
    return {
      error: raw,
      hint: 'When joining tables that share a column name (like id), prefix it with its table alias (e.g. b.id or a.id).',
    };
  }
  if (lower.includes('misuse of aggregate')) {
    return {
      error: raw,
      hint: 'Aggregate functions like COUNT() or AVG() cannot go inside WHERE — move that condition to HAVING after GROUP BY.',
    };
  }
  if (lower.includes('syntax error')) {
    return {
      error: raw,
      hint: 'Look for a missing comma between columns, an unclosed quote or parenthesis, or a misspelled keyword.',
    };
  }
  if (lower.includes('unique constraint failed')) {
    return {
      error: raw,
      hint: 'That primary key id already exists in the table. Try a new id or update the existing row.',
    };
  }
  return { error: raw };
}

function normalizeCell(val: CellValue): string | number | null {
  if (val === null || val === undefined) return null;
  if (val instanceof Uint8Array) return `[BLOB ${val.length}B]`;
  return val;
}

export function runQuery(db: Database, sql: string): QueryResult {
  const trimmed = sql.trim();
  if (!trimmed) {
    return {
      ok: false,
      columns: [],
      values: [],
      rowsAffected: 0,
      durationMs: 0,
      error: 'Write a SQL query before running.',
      hint: 'Try starting with SELECT * FROM books;',
    };
  }

  const start = performance.now();
  try {
    const results = db.exec(trimmed);
    const durationMs = Math.max(0.1, Number((performance.now() - start).toFixed(1)));
    const rowsAffected = db.getRowsModified();

    if (results.length === 0) {
      return {
        ok: true,
        columns: [],
        values: [],
        rowsAffected,
        durationMs,
        message:
          rowsAffected > 0
            ? `Statement completed — ${rowsAffected} ${rowsAffected === 1 ? 'row' : 'rows'} changed.`
            : 'Statement completed with no rows returned.',
      };
    }

    // Show the last result set when multiple statements are executed
    const last = results[results.length - 1];
    return {
      ok: true,
      columns: last.columns,
      values: last.values.map((row) => row.map(normalizeCell)),
      rowsAffected,
      durationMs,
    };
  } catch (err) {
    const durationMs = Math.max(0.1, Number((performance.now() - start).toFixed(1)));
    const rawMsg = err instanceof Error ? err.message : String(err);
    const { error, hint } = translateSqlError(rawMsg);
    return {
      ok: false,
      columns: [],
      values: [],
      rowsAffected: 0,
      durationMs,
      error,
      hint,
    };
  }
}

export function inspectSchema(db: Database): TableSchema[] {
  const tablesRes = db.exec(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name;"
  );
  if (tablesRes.length === 0) return [];

  const descriptions: Record<string, string> = {
    authors: 'Writers represented in the bookshop catalog.',
    books: 'Titles, pricing, page length, and stock flags.',
    customers: 'Registered readers and membership tiers.',
    orders: 'Individual book purchases with status tracking.',
  };

  return tablesRes[0].values.map(([rawName]) => {
    const name = String(rawName);
    const colsRes = db.exec(`PRAGMA table_info("${name}");`);
    const fkRes = db.exec(`PRAGMA foreign_key_list("${name}");`);
    const countRes = db.exec(`SELECT COUNT(*) FROM "${name}";`);

    const fkMap = new Map<string, string>();
    if (fkRes.length > 0) {
      for (const row of fkRes[0].values) {
        const fromCol = String(row[3]);
        const refTable = String(row[2]);
        const refCol = String(row[4]);
        fkMap.set(fromCol, `${refTable}.${refCol}`);
      }
    }

    const columns =
      colsRes.length > 0
        ? colsRes[0].values.map((row) => {
            const colName = String(row[1]);
            const colType = String(row[2] || 'TEXT');
            const isPk = Number(row[5]) > 0;
            const ref = fkMap.get(colName);
            return {
              name: colName,
              type: colType,
              isPk,
              isFk: Boolean(ref),
              references: ref,
            };
          })
        : [];

    const rowCount = countRes.length > 0 ? Number(countRes[0].values[0][0]) : 0;

    return {
      name,
      description: descriptions[name] || 'User-created table.',
      rowCount,
      columns,
    };
  });
}

function valuesEqual(a: string | number | null, b: string | number | null): boolean {
  if (a === null && b === null) return true;
  if (a === null || b === null) return false;
  if (typeof a === 'number' && typeof b === 'number') {
    return Math.abs(a - b) < 0.01;
  }
  return String(a).trim() === String(b).trim();
}

function rowKey(row: (string | number | null)[]): string {
  return JSON.stringify(
    row.map((v) => {
      if (typeof v === 'number') return Number(v.toFixed(2));
      return v === null ? null : String(v).trim();
    })
  );
}

export async function gradeLessonQuery(sql: string, check: LessonCheck): Promise<GradeResult> {
  const db = await createSeededDatabase();
  try {
    const queryResult = runQuery(db, sql);
    if (!queryResult.ok) {
      return {
        passed: false,
        feedback: 'Fix the SQL error above and check again.',
        queryResult,
      };
    }

    if (check.kind === 'mutation') {
      if (!check.verifySql || !check.expectedVerifyValue) {
        return {
          passed: true,
          feedback: 'Statement executed cleanly.',
          queryResult,
        };
      }
      const verify = runQuery(db, check.verifySql);
      if (!verify.ok) {
        return {
          passed: false,
          feedback: verify.error || 'Could not verify the table state after running your query.',
          queryResult,
        };
      }
      const outcome = check.expectedVerifyValue({ columns: verify.columns, values: verify.values });
      return {
        passed: outcome.passed,
        feedback: outcome.message,
        queryResult: outcome.passed ? { ...verify, message: outcome.message } : queryResult,
      };
    }

    // Query check against a clean reference snapshot
    const refDb = await createSeededDatabase();
    let refResult: QueryResult;
    try {
      refResult = runQuery(refDb, check.solutionSql);
    } finally {
      refDb.close();
    }

    if (queryResult.columns.length !== refResult.columns.length) {
      return {
        passed: false,
        feedback: `Expected ${refResult.columns.length} ${refResult.columns.length === 1 ? 'column' : 'columns'} (${refResult.columns.join(', ')}), but your query returned ${queryResult.columns.length}.`,
        queryResult,
      };
    }

    if (check.checkColumnNames) {
      const actualCols = queryResult.columns.map((c) => c.toLowerCase());
      const expectedCols = refResult.columns.map((c) => c.toLowerCase());
      const mismatch = expectedCols.find((col, i) => actualCols[i] !== col);
      if (mismatch) {
        return {
          passed: false,
          feedback: `Check your column aliases. Expected column names: ${refResult.columns.join(', ')}. Got: ${queryResult.columns.join(', ')}.`,
          queryResult,
        };
      }
    }

    if (queryResult.values.length !== refResult.values.length) {
      return {
        passed: false,
        feedback: `Expected ${refResult.values.length} ${refResult.values.length === 1 ? 'row' : 'rows'}, but your query returned ${queryResult.values.length}.`,
        queryResult,
      };
    }

    if (check.orderMatters) {
      for (let i = 0; i < refResult.values.length; i++) {
        for (let j = 0; j < refResult.columns.length; j++) {
          if (!valuesEqual(queryResult.values[i][j], refResult.values[i][j])) {
            return {
              passed: false,
              feedback: `Row ${i + 1} does not match the expected result. Double-check your ORDER BY direction and filter rules.`,
              queryResult,
            };
          }
        }
      }
    } else {
      const actualSorted = queryResult.values.map(rowKey).sort();
      const expectedSorted = refResult.values.map(rowKey).sort();
      for (let i = 0; i < expectedSorted.length; i++) {
        if (actualSorted[i] !== expectedSorted[i]) {
          return {
            passed: false,
            feedback: 'The row count matches, but one or more values differ from the expected answer. Check your condition or JOIN keys.',
            queryResult,
          };
        }
      }
    }

    return {
      passed: true,
      feedback: `Passed — ${queryResult.values.length} ${queryResult.values.length === 1 ? 'row' : 'rows'} matched the expected result.`,
      queryResult,
    };
  } finally {
    db.close();
  }
}
