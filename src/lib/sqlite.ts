import { mkdirSync } from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const defaultDbPath = path.join(process.cwd(), "data", "mizuki.db");

let dbInstance: Database.Database | undefined;

export type SqliteDatabase = Database.Database;

export function getSqliteDb(): SqliteDatabase {
  if (!dbInstance) {
    const dbPath = process.env.SQLITE_DB_PATH?.trim() || defaultDbPath;
    mkdirSync(path.dirname(dbPath), { recursive: true });
    const db = new Database(dbPath);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    dbInstance = db;
  }
  return dbInstance;
}
