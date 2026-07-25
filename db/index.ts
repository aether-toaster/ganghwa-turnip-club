import { env } from "cloudflare:workers";

let schemaReady: Promise<void> | null = null;

export function getD1(): D1Database {
  if (!env.DB) {
    throw new Error("공유 데이터베이스 연결을 찾을 수 없습니다.");
  }
  return env.DB;
}

export function ensureSchema() {
  schemaReady ??= (async () => {
    const db = getD1();
    await db.batch([
      db
        .prepare(
          `CREATE TABLE IF NOT EXISTS entries (
            id TEXT PRIMARY KEY,
            place_id TEXT NOT NULL,
            place_name TEXT,
            nickname TEXT NOT NULL,
            content TEXT NOT NULL,
            turnip TEXT NOT NULL,
            leaf INTEGER NOT NULL,
            entry_date TEXT NOT NULL,
            created_at INTEGER NOT NULL
          )`,
        ),
      db.prepare(
        "CREATE INDEX IF NOT EXISTS entries_date_idx ON entries(entry_date DESC, created_at DESC)",
      ),
      db.prepare(
        "CREATE INDEX IF NOT EXISTS entries_place_idx ON entries(place_id, created_at DESC)",
      ),
    ]);
  })().catch((error) => {
    schemaReady = null;
    throw error;
  });

  return schemaReady;
}
