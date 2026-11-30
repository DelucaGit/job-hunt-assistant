import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { migrate } from "./migrations";

const inMemory = ":memory:";

export function openDatabase(location: string): DatabaseSync {
  if (location !== inMemory) {
    mkdirSync(path.dirname(location), { recursive: true });
  }
  const database = new DatabaseSync(location);
  database.exec("PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  if (location !== inMemory) {
    database.exec("PRAGMA journal_mode = WAL;");
  }
  migrate(database);
  return database;
}
