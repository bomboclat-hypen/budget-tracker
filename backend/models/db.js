const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join('/app/data', 'budget.db');
const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS transactions (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    type       TEXT    NOT NULL CHECK(type IN ('expense','income')),
    amount     REAL    NOT NULL CHECK(amount > 0),
    category   TEXT    CHECK(category IN ('necessita','discrezionale','investimenti')),
    description TEXT   NOT NULL,
    date       TEXT    NOT NULL DEFAULT (date('now')),
    created_at TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS limits (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    scope      TEXT    NOT NULL UNIQUE,
    amount     REAL    NOT NULL CHECK(amount > 0),
    updated_at TEXT    NOT NULL DEFAULT (datetime('now'))
  );
`);

module.exports = db;
