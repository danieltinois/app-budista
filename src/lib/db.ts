/** Values that can be bound to a SQL statement. */
export type SqlValue = string | number | null;

export type SqlRunResult = { changes: number; lastInsertRowId: number };

/**
 * The subset of expo-sqlite's `SQLiteDatabase` the modules use. Keeping it
 * small lets tests run the same SQL on Node's built-in SQLite.
 */
export interface SqlDatabase {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, params: SqlValue[]): Promise<SqlRunResult>;
  getAllAsync<T>(source: string, params: SqlValue[]): Promise<T[]>;
  getFirstAsync<T>(source: string, params: SqlValue[]): Promise<T | null>;
}
