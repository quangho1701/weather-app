import { z } from "zod";
import { locationInputSchema, dateSchema } from "@/lib/validation";
import { readRecord, saveRecord } from "./db";
import { getTemperatureRange } from "./services/weather";
import { AppError, errorResponse } from "./errors";
export const recordId = z.string().uuid();
export type Context = { params: Promise<{ id: string }> };
export async function respond(fn: () => Promise<unknown>, status = 200) {
  try {
    const data = await fn();
    return status === 204
      ? new Response(null, { status })
      : Response.json(
          { data },
          { status, headers: { "Cache-Control": "no-store" } },
        );
  } catch (e) {
    return errorResponse(e);
  }
}
const shape = z
  .object({
    input: locationInputSchema,
    startDate: dateSchema,
    endDate: dateSchema,
  })
  .strict();
export async function writeRecord(req: Request, id?: string) {
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    throw new AppError("INVALID_INPUT", "Send JSON.", 400);
  const reader = req.body?.getReader();
  let raw = "";
  if (reader) {
    const decoder = new TextDecoder();
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 4096) {
        await reader.cancel();
        throw new AppError("INVALID_INPUT", "Request too large.", 400);
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
  }
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    throw new AppError("INVALID_INPUT", "Invalid JSON.", 400);
  }
  const patch = shape
    .partial()
    .refine((v) => Object.keys(v).length > 0)
    .parse(payload);
  const { input, startDate, endDate } = shape.parse(
    id
      ? ((old) => ({
          input: old.input,
          startDate: old.startDate,
          endDate: old.endDate,
          ...patch,
        }))(await readRecord(id))
      : patch,
  );
  return saveRecord(
    await getTemperatureRange(input, { startDate, endDate }),
    id,
  );
}
