import { z } from "zod";
import { recordId, type Context } from "@/server/records";
import { readRecord } from "@/server/db";
import { errorResponse } from "@/server/errors";
import { csv } from "@/server/export";
export async function GET(req: Request, ctx: Context) {
  try {
    const format = z
      .enum(["csv", "json"])
      .parse(new URL(req.url).searchParams.get("format"));
    const record = await readRecord(recordId.parse((await ctx.params).id));
    return new Response(
      format === "csv"
        ? csv(record)
        : JSON.stringify(
            { ...record, units: "Celsius", provider: "Open-Meteo" },
            null,
            2,
          ),
      {
        headers: {
          "Content-Type":
            format === "csv" ? "text/csv; charset=utf-8" : "application/json",
          "Cache-Control": "no-store",
          "Content-Disposition":
            'attachment; filename="weather-' +
            record.startDate +
            "-" +
            record.id +
            "." +
            format +
            '"',
        },
      },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
