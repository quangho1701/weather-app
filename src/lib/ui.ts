import type { LocationInput } from "./validation";
import type { getWeather } from "@/server/services/weather";
export type Weather = Awaited<ReturnType<typeof getWeather>>;
export const temp = (n: number | null, c: boolean) =>
  n === null ? "—" : Math.round(c ? n : n * 1.8 + 32) + "°" + (c ? "C" : "F");
export const wind = (n: number | null, c: boolean) =>
  n === null ? "—" : Math.round(c ? n : n / 1.609344) + (c ? " km/h" : " mph");
export const day = (d: string) =>
  new Date(d + "T12:00Z").toLocaleDateString("en-US", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
  });
export const query = (input: LocationInput) =>
  new URLSearchParams(
    Object.entries(input).map(([k, v]) => [k, String(v)]),
  ).toString();
export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, init);
  if (r.status === 204) return undefined as T;
  const body = await r.json().catch(() => null);
  if (!r.ok || !body?.data)
    throw Error(body?.error?.message || "Connection failed. Please retry.");
  return body.data;
}
