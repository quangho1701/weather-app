import { ArrowUpRight, CloudSun } from "lucide-react";
import Link from "next/link";

export default function HomePage() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-6 sm:px-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 py-6">
        <Link href="/" className="inline-flex items-center gap-2 text-xl font-bold tracking-tight" aria-label="WeatherWise home">
          <CloudSun className="text-teal-700" size={30} aria-hidden="true" />
          WeatherWise
        </Link>
        <a className="inline-flex items-center gap-1 text-sm font-medium text-teal-800 underline-offset-4 hover:underline"
          href="https://github.com/quangho1701/weather-app" target="_blank" rel="noreferrer">
          View source <ArrowUpRight size={16} aria-hidden="true" />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </header>

      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col justify-center py-16 sm:py-24">
        <p className="mb-5 text-sm font-semibold uppercase tracking-widest text-teal-800">Weather &amp; destination planning</p>
        <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
          A clearer view<br className="hidden sm:block" /> of your day.
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
          Know the conditions. Plan with confidence. WeatherWise brings weather and useful destination insights together.
        </p>
        <section aria-labelledby="project-status" className="mt-10 max-w-xl rounded-2xl border border-teal-200 bg-teal-50 p-6">
          <h2 id="project-status" className="font-semibold text-teal-950">A new forecast is on the horizon</h2>
          <p className="mt-2 leading-relaxed text-teal-900">
            This project is under construction. Live weather search, forecasts, and saved requests are coming next.
          </p>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-6 text-sm text-slate-600">
        Built by <span className="font-medium text-slate-900">Quang Ho</span>
      </footer>
    </div>
  );
}
