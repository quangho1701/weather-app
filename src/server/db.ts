import "server-only";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import {
  pgSchema,
  uuid,
  text,
  date,
  doublePrecision,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";
import { eq, desc, sql } from "drizzle-orm";
import type { LocationInput } from "@/lib/validation";
import type { TemperatureDay } from "@/lib/weather-types";
import type { getTemperatureRange } from "./services/weather";
import { AppError } from "./errors";
const schema = pgSchema("weather");
const requests = schema.table("requests", {
  id: uuid().defaultRandom().primaryKey(),
  input: jsonb().$type<LocationInput>().notNull(),
  name: text().notNull(),
  latitude: doublePrecision().notNull(),
  longitude: doublePrecision().notNull(),
  timezone: text().notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  retrievedAt: timestamp("retrieved_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
const daily = schema.table("daily", {
  requestId: uuid("request_id").notNull(),
  date: date().notNull(),
  minimumC: doublePrecision("minimum_c").notNull(),
  maximumC: doublePrecision("maximum_c").notNull(),
  meanC: doublePrecision("mean_c").notNull(),
  source: text().$type<TemperatureDay["source"]>().notNull(),
});
function connect(url: string) {
  return drizzle(
    postgres(url, {
      max: 1,
      prepare: false,
      ssl: ["localhost", "127.0.0.1"].includes(new URL(url).hostname)
        ? false
        : "require",
      idle_timeout: 20,
      max_lifetime: 600,
      connect_timeout: 6,
    }),
  );
}
let client: ReturnType<typeof connect> | undefined;
async function database<T>(fn: (db: ReturnType<typeof connect>) => Promise<T>) {
  try {
    if (!process.env.DATABASE_URL) throw Error();
    return await fn((client ??= connect(process.env.DATABASE_URL)));
  } catch (e) {
    if (e instanceof AppError) throw e;
    throw new AppError(
      "DATABASE_UNAVAILABLE",
      "Saved requests are unavailable. Please retry later.",
      503,
    );
  }
}
function found<T>(rows: T[]) {
  if (!rows.length)
    throw new AppError("NOT_FOUND", "This request no longer exists.", 404);
  return rows[0];
}
export const ready = () =>
  database(async (db) => {
    await db.execute(sql`select id from weather.requests limit 0`);
    return { ready: true };
  });
export const listRecords = (page: number) =>
  database(async (db) => {
    const rows = await db
      .select()
      .from(requests)
      .orderBy(desc(requests.createdAt), desc(requests.id))
      .limit(21)
      .offset((page - 1) * 20);
    return { records: rows.slice(0, 20), hasNext: rows.length > 20, page };
  });
export const readRecord = (id: string) =>
  database((db) =>
    db.transaction(async (tx) => {
      const record = found(
        await tx
          .select()
          .from(requests)
          .where(eq(requests.id, id))
          .for("share"),
      );
      const rows = await tx
        .select()
        .from(daily)
        .where(eq(daily.requestId, id))
        .orderBy(daily.date);
      return {
        ...record,
        daily: rows.map(({ date, minimumC, maximumC, meanC, source }) => ({
          date,
          minimumC,
          maximumC,
          meanC,
          source,
        })),
      };
    }),
  );
export const saveRecord = (
  data: Awaited<ReturnType<typeof getTemperatureRange>>,
  id?: string,
) =>
  database((db) =>
    db.transaction(async (tx) => {
      const values = {
        ...data.location,
        startDate: data.startDate,
        endDate: data.endDate,
        retrievedAt: new Date(data.retrievedAt),
      };
      const record = found(
        id
          ? await tx
              .update(requests)
              .set({ ...values, updatedAt: new Date() })
              .where(eq(requests.id, id))
              .returning()
          : await tx.insert(requests).values(values).returning(),
      );
      if (id) await tx.delete(daily).where(eq(daily.requestId, id));
      await tx
        .insert(daily)
        .values(data.daily.map((row) => ({ ...row, requestId: record.id })));
      return { ...record, daily: data.daily };
    }),
  );
export const deleteRecord = (id: string) =>
  database(async (db) =>
    found(
      await db
        .delete(requests)
        .where(eq(requests.id, id))
        .returning({ id: requests.id }),
    ),
  );
