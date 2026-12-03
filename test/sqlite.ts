import { DatabaseSync } from 'node:sqlite';

import type { SqlDatabase, SqlValue } from '@/lib/db';

/** In-memory SQLite (Node's built-in driver) behind the app's SqlDatabase interface. */
export function createTestDatabase(): SqlDatabase {
  const db = new DatabaseSync(':memory:');
  return {
    async execAsync(source) {
      db.exec(source);
    },
    async runAsync(source, params: SqlValue[]) {
      const result = db.prepare(source).run(...params);
      return { changes: Number(result.changes), lastInsertRowId: Number(result.lastInsertRowid) };
    },
    async getAllAsync<T>(source: string, params: SqlValue[]) {
      return db.prepare(source).all(...params) as T[];
    },
    async getFirstAsync<T>(source: string, params: SqlValue[]) {
      return (db.prepare(source).get(...params) as T | undefined) ?? null;
    },
  };
}

/** A clock the test can move forward. */
export function createTestClock(start: string) {
  let current = new Date(start);
  return {
    now: () => new Date(current),
    set(value: string) {
      current = new Date(value);
    },
  };
}
