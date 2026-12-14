import { it, expect, vi, afterEach } from "vitest";
import { GET } from "@/app/api/air-quality/route";
afterEach(() => vi.unstubAllGlobals());
it("keeps missing PM2.5 separate from a zero reading and caches AQI independently", async () => {
  const fetcher = vi.fn(async () =>
    Response.json({
      timezone: "UTC",
      current: { time: "2026-12-14T00:00", pm2_5: null, us_aqi: 0 },
    }),
  );
  vi.stubGlobal("fetch", fetcher);
  const req = new Request(
    "http://localhost/api/air-quality?kind=coordinates&latitude=0&longitude=0",
  );
  expect((await (await GET(req)).json()).data).toMatchObject({
    pm25: null,
    usAqi: 0,
  });
  await GET(req);
  expect(fetcher).toHaveBeenCalledTimes(1);
});
