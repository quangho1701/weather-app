import { parseLocationQuery } from "@/lib/validation";
import { errorResponse, jsonResponse } from "@/server/errors";
import { getWeather } from "@/server/services/weather";

export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    return jsonResponse(await getWeather(parseLocationQuery(new URL(request.url).searchParams)));
  } catch (error) { return errorResponse(error); }
}
