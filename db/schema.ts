import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const entries = sqliteTable(
  "entries",
  {
    id: text("id").primaryKey(),
    placeId: text("place_id").notNull(),
    placeName: text("place_name"),
    nickname: text("nickname").notNull(),
    content: text("content").notNull(),
    turnip: text("turnip").notNull(),
    leaf: integer("leaf").notNull(),
    entryDate: text("entry_date").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    index("entries_date_idx").on(table.entryDate, table.createdAt),
    index("entries_place_idx").on(table.placeId, table.createdAt),
  ],
);
