"use client";
import { Records } from "@/components/records";
import { Brief } from "@/components/brief";
import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import {
  CloudSun,
  Sun,
  Cloud,
  CloudRain,
  CloudFog,
  CloudLightning,
  Snowflake,
  Droplets,
  Wind,
  MapPin,
} from "lucide-react";
import { Finder } from "@/components/search";
import { api, day, query, temp, wind, type Weather } from "@/lib/ui";
import type { LocationInput } from "@/lib/validation";
function Condition({ code }: { code: number | null }) {
  const [Icon, label] =
    code === null
      ? ([Cloud, "Unavailable"] as const)
      : code === 0
        ? ([Sun, "Clear"] as const)
        : code <= 2
          ? ([CloudSun, "Partly cloudy"] as const)
          : code === 3
            ? ([Cloud, "Overcast"] as const)
            : code <= 48
              ? ([CloudFog, "Fog"] as const)
              : code >= 95
                ? ([CloudLightning, "Thunderstorms"] as const)
                : (code >= 71 && code <= 77) || code >= 85
                  ? ([Snowflake, "Snow"] as const)
                  : ([CloudRain, code < 60 ? "Drizzle" : "Rain"] as const);
  return (
    <span className="condition">
      <Icon />
      {label}
    </span>
  );
}
function Clock({ zone }: { zone: string }) {
  const [now, set] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => set(new Date()), 30000);
    return () => clearInterval(t);
  }, []);
  return (
    <span>
      {now.toLocaleTimeString("en-US", {
        timeZone: zone,
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: "short",
      })}
    </span>
  );
}
export default function Home() {
  const [c, metric] = useState(false),
    [report, show] = useState<Weather>(),
    [error, say] = useState(""),
    [busy, wait] = useState(false);
  const ctrl = useRef<AbortController | null>(null),
    last = useRef<LocationInput | null>(null);
  useEffect(() => {
    try {
      if (localStorage.units === "C") queueMicrotask(() => metric(true));
    } catch {}
    return () => ctrl.current?.abort();
  }, []);
  async function load(input: LocationInput) {
    ctrl.current?.abort();
    const request = new AbortController();
    ctrl.current = request;
    last.current = input;
    wait(true);
    say("");
    show(undefined);
    try {
      const data = await api<Weather>("/api/weather?" + query(input), {
        signal: request.signal,
      });
      if (!request.signal.aborted) show(data);
    } catch (e) {
      if (!request.signal.aborted) say((e as Error).message);
    } finally {
      if (!request.signal.aborted) wait(false);
    }
  }
  return (
    <div className="shell">
      <header>
        <Link href="/" className="logo">
          <CloudSun />
          WeatherWise
        </Link>
        <nav>
          <a href="#weather">Weather</a>
          <a href="#saved">Saved requests</a>
          <a href="#about">About</a>
        </nav>
        <div className="units">
          {["F", "C"].map((u) => (
            <button
              key={u}
              aria-pressed={c === (u === "C")}
              onClick={() => {
                metric(u === "C");
                try {
                  localStorage.units = u;
                } catch {}
              }}
            >
              °{u}
            </button>
          ))}
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>
        <section id="weather" className={report ? "compact" : "intro"}>
          <div className="kicker">Destination forecast</div>
          <h1>{report ? "Explore another place" : "Where are you headed?"}</h1>
          <Finder select={load} examples={!report} />
        </section>
        {busy && (
          <div className="loading" role="status">
            Getting the latest forecast…
          </div>
        )}
        {error && (
          <p role="alert">
            {error} <button onClick={() => load(last.current!)}>Retry</button>
          </p>
        )}
        {report && (
          <>
            <div className="heading">
              <h2>
                <MapPin />
                {report.location.name}
              </h2>
              <button onClick={() => load(report.location.input)}>
                Refresh
              </button>
            </div>
            <section className="now">
              <div>
                <Clock zone={report.location.timezone} />
                <strong>{temp(report.current.temperatureC, c)}</strong>
                <Condition code={report.current.weatherCode} />
              </div>
              <div>
                <p>
                  Feels like{" "}
                  <b>{temp(report.current.apparentTemperatureC, c)}</b>
                </p>
                <p>
                  <Droplets />
                  Humidity{" "}
                  <b>
                    {report.current.humidityPercent === null
                      ? "—"
                      : report.current.humidityPercent + "%"}
                  </b>
                </p>
                <p>
                  <Wind />
                  Wind <b>{wind(report.current.windKmh, c)}</b>
                </p>
              </div>
            </section>
            <small>
              Conditions at {report.current.observedAtLocal.replace("T", " ")}{" "}
              local · Retrieved {new Date(report.retrievedAt).toLocaleString()}{" "}
              · Cached up to 5 min
            </small>
            <h2>Five-day forecast</h2>
            <div className="days">
              {report.forecast.map((d, i) => (
                <article key={d.date}>
                  <b>{i ? day(d.date) : "Today"}</b>
                  <Condition code={d.weatherCode} />
                  <p>
                    <b>{temp(d.maximumC, c)}</b> / {temp(d.minimumC, c)}
                  </p>
                  <small>
                    <Droplets />
                    {d.precipitationProbability === null
                      ? "—"
                      : d.precipitationProbability + "%"}{" "}
                    precip.
                  </small>
                  <small>
                    <Wind />
                    {wind(d.maximumWindKmh, c)}
                  </small>
                </article>
              ))}
            </div>
            <Brief report={report} c={c} />
          </>
        )}
        <Records weather={report} c={c} />
        <section id="about">
          <h2>About WeatherWise</h2>
          <p>
            Built by Quang Ho for the full-stack internship assessment. Check a
            destination’s forecast, compare daily temperatures and save a dated
            report for later.
          </p>
          <p>
            <a href="https://www.linkedin.com/school/pmaccelerator/">
              Product Manager Accelerator
            </a>{" "}
            helps aspiring and experienced product managers develop practical
            product and leadership skills through hands-on projects, coaching
            and career support.
          </p>
        </section>
      </main>
      <footer>
        Built by Quang Ho{" "}
        <span>
          Data from <a href="https://open-meteo.com/">Open-Meteo</a> and{" "}
          <a href="https://www.geonames.org/">GeoNames</a>
        </span>
      </footer>
    </div>
  );
}
