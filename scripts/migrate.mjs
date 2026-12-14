import postgres from "postgres";
import { readFile } from "node:fs/promises";
const url = process.env.MIGRATION_DATABASE_URL;
if (!url) throw Error("Set MIGRATION_DATABASE_URL for the target database.");
const local = ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
const db = postgres(url, {
  max: 1,
  prepare: false,
  ssl: local ? false : "require",
  connect_timeout: 8,
});
try {
  const sql = await readFile(
    new URL("../drizzle/001_weather.sql", import.meta.url),
    "utf8",
  );
  await db.begin(async (tx) => {
    await tx.unsafe(sql).simple();
  });
  console.log("Weather schema ready.");
} finally {
  await db.end();
}
