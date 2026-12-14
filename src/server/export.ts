export function csvCell(value: unknown) {
  if (typeof value === "number") return String(value);
  const str = String(value);
  return (
    '"' +
    (/^[\s]*[=+@-]|^[\t\r\n]/.test(str) ? "'" : "") +
    str.replaceAll('"', '""') +
    '"'
  );
}
import type { readRecord } from "./db";
export function csv(record: Awaited<ReturnType<typeof readRecord>>) {
  return (
    [
      "request_id,location,latitude,longitude,timezone,start_date,end_date,date,minimum_c,maximum_c,mean_c,source,retrieved_at,provider",
      ...record.daily.map((d) =>
        [
          record.id,
          record.name,
          record.latitude,
          record.longitude,
          record.timezone,
          record.startDate,
          record.endDate,
          d.date,
          d.minimumC,
          d.maximumC,
          d.meanC,
          d.source,
          record.retrievedAt.toISOString(),
          "Open-Meteo",
        ]
          .map(csvCell)
          .join(","),
      ),
    ].join("\r\n") + "\r\n"
  );
}
