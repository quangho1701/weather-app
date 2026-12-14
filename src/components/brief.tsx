import { useState, useEffect } from "react";
import { api, query, type Weather } from "@/lib/ui";
import { brief } from "@/lib/brief";
type Air = {
  usAqi: number | null;
  pm25: number | null;
  observedAtLocal: string;
  retrievedAt: string;
};
export function Brief({ report, c }: { report: Weather; c: boolean }) {
  const [air, set] = useState<Air>(),
    [error, fail] = useState(false),
    [tries, retry] = useState(0);
  const url = "/api/air-quality?" + query(report.location.input);
  useEffect(() => {
    const ctrl = new AbortController();
    api<Air>(url, { signal: ctrl.signal })
      .then((v) => {
        if (!ctrl.signal.aborted) set(v);
      })
      .catch(() => {
        if (!ctrl.signal.aborted) fail(true);
      });
    return () => ctrl.abort();
  }, [url, tries]);
  const tips = brief(report.forecast, c);
  return (
    <div className="brief">
      <article>
        <h3>Current air quality</h3>
        {air ? (
          <>
            <p className="aqi">
              {air.usAqi ?? "—"} <small>US AQI</small>
            </p>
            <p>PM2.5 · {air.pm25 ?? "—"} µg/m³</p>
            <small>
              {air.observedAtLocal.replace("T", " ")} local · Retrieved{" "}
              {new Date(air.retrievedAt).toLocaleString()}
            </small>
          </>
        ) : error ? (
          <p role="alert">
            Air quality unavailable.
            <button
              onClick={() => {
                fail(false);
                retry((t) => t + 1);
              }}
            >
              Retry air quality
            </button>
          </p>
        ) : (
          <p role="status">Checking air quality…</p>
        )}
        <p>
          <small>
            Model estimates from{" "}
            <a href="https://atmosphere.copernicus.eu/">CAMS ENSEMBLE</a> via{" "}
            <a href="https://open-meteo.com/en/docs/air-quality-api">
              Open-Meteo
            </a>
          </small>
        </p>
      </article>
      <article>
        <h3>Things to consider</h3>
        {tips.length ? (
          tips.map((t) => <p key={t}>{t}</p>)
        ) : (
          <p>
            Available values show no planning flags for rain, wind or
            temperature. Check daily details before heading out.
          </p>
        )}
      </article>
    </div>
  );
}
