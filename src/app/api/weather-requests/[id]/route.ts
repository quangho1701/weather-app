import { respond, writeRecord, recordId, type Context } from "@/server/records";
import { readRecord, deleteRecord } from "@/server/db";
export function GET(_: Request, ctx: Context) {
  return respond(async () => readRecord(recordId.parse((await ctx.params).id)));
}
export function PATCH(req: Request, ctx: Context) {
  return respond(async () =>
    writeRecord(req, recordId.parse((await ctx.params).id)),
  );
}
export function DELETE(_: Request, ctx: Context) {
  return respond(
    async () => deleteRecord(recordId.parse((await ctx.params).id)),
    204,
  );
}
