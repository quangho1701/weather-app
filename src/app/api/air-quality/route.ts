import { errorResponse, jsonResponse } from "@/server/errors";
import { parseLocationQuery } from "@/lib/validation";
import { resolveLocation } from "@/server/services/locations";
import { providerGet } from "@/server/providers/client";
import { timezoneSchema } from "@/server/providers/schemas";
import { z } from "zod";
const schema = z.object({
  timezone: timezoneSchema,
  current: z.object({
    time: z.iso.datetime({ local: true }),
    us_aqi: z.number().nonnegative().nullable(),
    pm2_5: z.number().nonnegative().nullable(),
  }),
});
export async function GET(req: Request) {
  try {
    const { latitude, longitude, timezone } = await resolveLocation(
      parseLocationQuery(new URL(req.url).searchParams),
    );
    const { value, retrievedAt } = await providerGet(
      "air",
      {
        latitude,
        longitude,
        timezone: timezone ?? "auto",
        current: "us_aqi,pm2_5",
      },
      schema,
      900,
    );
    return jsonResponse({
      timezone: value.timezone,
      observedAtLocal: value.current.time,
      usAqi: value.current.us_aqi,
      pm25: value.current.pm2_5,
      retrievedAt,
    });
  } catch (e) {
    return errorResponse(e);
  }
}
