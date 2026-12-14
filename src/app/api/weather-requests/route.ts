import { respond, writeRecord } from "@/server/records";
import { listRecords } from "@/server/db";
import { queryObject } from "@/lib/validation";
import { z } from "zod";
export function GET(req: Request) {
  return respond(async () => {
    const { page } = z
      .object({
        page: z
          .string()
          .regex(/^[1-9]\d{0,5}$/)
          .default("1"),
      })
      .strict()
      .parse(queryObject(new URL(req.url).searchParams));
    return listRecords(Number(page));
  });
}
export function POST(req: Request) {
  return respond(() => writeRecord(req), 201);
}
