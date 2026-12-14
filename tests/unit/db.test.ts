import { it, expect, vi } from "vitest";
import { saveRecord, readRecord, deleteRecord, listRecords } from "@/server/db";
import { placeInput } from "../support/fixtures";
it.skipIf(!process.env.TEST_DATABASE_URL)(
  "persists snapshots, rolls back invalid replacement rows, paginates and cascades",
  async () => {
    const url = process.env.TEST_DATABASE_URL!;
    if (
      !["127.0.0.1", "localhost"].includes(new URL(url).hostname) ||
      new URL(url).pathname != "/weatherwise_test"
    )
      throw Error("Use isolated local weatherwise_test");
    vi.stubEnv("DATABASE_URL", url);
    const data = {
      location: {
        input: placeInput,
        latitude: 39,
        longitude: -86,
        name: "Indianapolis",
        timezone: "America/Indiana/Indianapolis",
      },
      startDate: "2025-01-01",
      endDate: "2025-01-01",
      retrievedAt: new Date().toISOString(),
      daily: [
        {
          date: "2025-01-01",
          minimumC: 1,
          maximumC: 4,
          meanC: 2,
          source: "historical" as const,
        },
      ],
      attribution: { name: "Open-Meteo", url: "https://open-meteo.com/" },
    };
    const ids: string[] = [];
    try {
      for (let i = 0; i < 21; i++) ids.push((await saveRecord(data)).id);
      expect((await listRecords(1)).hasNext).toBe(true);
      expect((await listRecords(2)).records.length).toBeGreaterThan(0);
      const id = ids[0];
      await expect(
        saveRecord(
          {
            ...data,
            location: { ...data.location, name: "Fail" },
            daily: [...data.daily, ...data.daily],
          },
          id,
        ),
      ).rejects.toMatchObject({ status: 503 });
      expect(await readRecord(id)).toMatchObject({
        name: "Indianapolis",
        daily: data.daily,
      });
      await saveRecord(
        { ...data, daily: [{ ...data.daily[0], meanC: 3 }] },
        id,
      );
      expect((await readRecord(id)).daily[0].meanC).toBe(3);
      await deleteRecord(id);
      ids.shift();
      await expect(readRecord(id)).rejects.toMatchObject({ status: 404 });
      await expect(deleteRecord(id)).rejects.toMatchObject({ status: 404 });
    } finally {
      for (const id of ids) await deleteRecord(id);
      vi.unstubAllEnvs();
    }
  },
  30000,
);
