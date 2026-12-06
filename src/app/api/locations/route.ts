import { z } from "zod";
import { queryObject, searchQuerySchema } from "@/lib/validation";
import { errorResponse, jsonResponse } from "@/server/errors";
import { searchLocations } from "@/server/services/locations";

export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    const { q } = z.object({ q: searchQuerySchema }).strict().parse(queryObject(new URL(request.url).searchParams));
    return jsonResponse({ locations: await searchLocations(q) });
  } catch (error) { return errorResponse(error); }
}
