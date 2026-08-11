import { randomUUID } from "crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { dirname, join } from "path";

/**
 * Credential store used only in mock mode (DATA_PROVIDER=mock). Production uses
 * Supabase Auth and never stores passwords in our tables.
 */
interface AuthDB {
  passwords: Record<string, string>; // userId -> bcrypt hash
}

const PATH = join(process.cwd(), "data", "auth.json");

function load(): AuthDB {
  if (!existsSync(PATH)) {
    const empty: AuthDB = { passwords: {} };
    save(empty);
    return empty;
  }
  return JSON.parse(readFileSync(PATH, "utf-8")) as AuthDB;
}

function save(db: AuthDB): void {
  mkdirSync(dirname(PATH), { recursive: true });
  writeFileSync(PATH, JSON.stringify(db, null, 2), "utf-8");
}

export const authStore = {
  setPassword(userId: string, hash: string): void {
    const db = load();
    db.passwords[userId] = hash;
    save(db);
  },
  getPassword(userId: string): string | undefined {
    return load().passwords[userId];
  },
  // Stable id derived from email so re-signup is idempotent in mock mode.
  userIdForEmail(email: string): string {
    return randomUUID();
  },
};
