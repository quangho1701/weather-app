import { ready } from "@/server/db";
import { respond } from "@/server/records";
export const dynamic = "force-dynamic";
export function GET() {
  return respond(ready);
}
