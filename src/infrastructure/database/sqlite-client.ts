import * as SQLite from 'expo-sqlite';

export interface SqlRunResult {
  readonly changes: number;
  readonly lastInsertRowId: number;
}

export interface SqlDatabaseLike {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, ...params: (string | number | null)[]): Promise<SqlRunResult>;
  getFirstAsync<T>(source: string, ...params: (string | number | null)[]): Promise<T | null>;
  getAllAsync<T>(source: string, ...params: (string | number | null)[]): Promise<T[]>;
}

const DATABASE_NAME = 'lume-reader.db';

const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS books (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  file_uri TEXT NOT NULL,
  file_name TEXT NOT NULL,
  cover_uri TEXT,
  progress_percent INTEGER NOT NULL DEFAULT 0,
  current_cfi TEXT,
  current_chapter_title TEXT,
  current_page INTEGER NOT NULL DEFAULT 0,
  total_pages INTEGER NOT NULL DEFAULT 0,
  last_opened_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS bookmarks (
  id TEXT PRIMARY KEY NOT NULL,
  book_id TEXT NOT NULL,
  cfi TEXT NOT NULL,
  page_number INTEGER NOT NULL,
  chapter_title TEXT NOT NULL,
  excerpt TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_book_id ON bookmarks(book_id);

CREATE TABLE IF NOT EXISTS highlights (
  id TEXT PRIMARY KEY NOT NULL,
  book_id TEXT NOT NULL,
  cfi_range TEXT NOT NULL,
  text TEXT NOT NULL,
  note TEXT,
  color TEXT NOT NULL DEFAULT 'amber',
  chapter_title TEXT NOT NULL,
  page_number INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_highlights_book_id ON highlights(book_id);

CREATE TABLE IF NOT EXISTS preferences (
  id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
  font_level INTEGER NOT NULL DEFAULT 2,
  theme_mode TEXT NOT NULL DEFAULT 'system',
  font_family TEXT NOT NULL DEFAULT 'serif',
  line_spacing TEXT NOT NULL DEFAULT 'normal',
  margin_level TEXT NOT NULL DEFAULT 'normal',
  reading_flow TEXT NOT NULL DEFAULT 'paginated',
  brightness REAL NOT NULL DEFAULT 1.0
);
`;

const MIGRATION_STATEMENTS: readonly string[] = [
  'ALTER TABLE books ADD COLUMN cover_uri TEXT;',
  "ALTER TABLE preferences ADD COLUMN font_family TEXT NOT NULL DEFAULT 'serif';",
  "ALTER TABLE preferences ADD COLUMN line_spacing TEXT NOT NULL DEFAULT 'normal';",
  "ALTER TABLE preferences ADD COLUMN margin_level TEXT NOT NULL DEFAULT 'normal';",
  "ALTER TABLE preferences ADD COLUMN reading_flow TEXT NOT NULL DEFAULT 'paginated';",
  'ALTER TABLE preferences ADD COLUMN brightness REAL NOT NULL DEFAULT 1.0;',
];

export async function initializeDatabase(db: SqlDatabaseLike): Promise<void> {
  try {
    await db.execAsync('PRAGMA journal_mode = WAL;');
  } catch {
    // Ignore WAL mode failure on environments that do not support it
  }
  await db.execAsync(SCHEMA_SQL);

  // Idempotent column migrations for existing V1 databases
  for (const statement of MIGRATION_STATEMENTS) {
    try {
      await db.execAsync(statement);
    } catch {
      // Column already exists
    }
  }
}

export async function openAppDatabase(): Promise<SqlDatabaseLike> {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  await initializeDatabase(db);
  return db;
}
