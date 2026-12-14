# Completed Tech Assessments #1 and #2 — Full Stack

**WeatherWise** helps travelers check current conditions, spot rain and temperature changes, and save a dated temperature report. Built by **Quang Ho** for PM Accelerator.

[Live demo](https://weatherwise-quangho.vercel.app) · [Assessment checklist](docs/progress.md) · [API examples](docs/api.md) · [Database setup](docs/setup.md) · [Demo walkthrough](docs/demo.md) · [CI](https://github.com/quangho1701/weather-app/actions)

The live demo supports location search, current conditions, five-day forecasts and air quality. Saved requests use Supabase PostgreSQL and can be edited, exported as JSON or CSV, and deleted. You can test the full workflow locally using the setup below.

![Weather search and destination suggestions](docs/home.png)

## Run locally

Use Node.js 24, npm 11 and PostgreSQL. Dependencies are listed in [package.json](package.json) and pinned in [package-lock.json](package-lock.json).

```sh
git clone https://github.com/quangho1701/weather-app.git
cd weather-app
npm ci
```

Copy `.env.example` to `.env.local`. Set `DATABASE_URL` and `MIGRATION_DATABASE_URL` to your development database. Use Supabase’s session pooler on port 5432, or a local PostgreSQL URL such as `postgres://user:password@127.0.0.1:5432/weatherwise` for an existing database. Run the following in the repository root.

```sh
npm run db:migrate
npm run dev
```

Open [localhost:3000](http://localhost:3000). Search for a city, postal code or latitude and longitude. Pick a result to load the forecast, select dates and save a report. Reopen it under Saved requests to change the location or dates, export CSV or JSON, or delete it. Device location requires localhost or HTTPS and browser permission.

Weather search works without a database or API key. Without PostgreSQL, saved requests show an availability error. **Saved reports are public and editable by everyone** with access to the app. Saving a device location stores its coordinates. Use a city for a less precise report.

## Assessment features

| Area | Implementation |
| --- | --- |
| Frontend | React and TypeScript, keyboard search, geolocation, weather icons and metric/imperial units. CSS grids reflow at tablet and phone widths. |
| Frontend standout | Five destination-local days, explicit no-match and permission states, and retryable weather errors. |
| Backend | Next.js REST handlers, Zod validation, Drizzle and PostgreSQL. Requests and daily rows are saved in one transaction. |
| Backend standout | Separate live air-quality API with US AQI and PM2.5. Forecast-based planning tips explain their day and threshold. |
| Export | CSV and JSON downloads use stored temperatures even when the provider is offline. |

[Desktop dashboard](docs/weather-1440.png) · [Mobile dashboard](docs/weather-375.png)

## Design decisions

The [architecture](docs/architecture.md) separates the browser, REST handlers, provider adapters and database. Named selections are checked against their original query. A date range can contain 1–31 days from 1940-01-01 through six days ahead in the destination’s time zone. ERA5 provides historical reanalysis through seven days ago. Recent model data and forecasts cover the rest. Every day needs a minimum, mean and maximum in Celsius before a write. Editing replaces the snapshot atomically. A saved forecast does not become an observation as time passes.

Current US AQI and PM2.5 are model estimates for the selected location. Their independent request can fail without blocking weather or saved reports. A bounded per-process cache retains provider retrieval times. Free API quotas and hosting inactivity limits apply.

## Verification

- `npm test` runs deterministic tests. The database test requires an isolated local database named `weatherwise_test` in the shell variable `TEST_DATABASE_URL`.
- `npm run check` lints, checks types and builds for production. Use `npm start` to serve the build.
- `npm run test:live` exercises live external weather data separately from CI.
- For browser tests, migrate the isolated test database, run `npm run build`, `npx playwright install chromium`, then `npm run test:e2e`. Playwright starts the production build on port 3100 with test-only provider fixtures and real PostgreSQL. See [setup](docs/setup.md).

## Credits

Weather and air data via [Open-Meteo](https://open-meteo.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), place data from [GeoNames](https://www.geonames.org/), and air-quality estimates from [CAMS](https://atmosphere.copernicus.eu/). WeatherWise converts units, combines date ranges and derives planning suggestions. See [provider terms](https://open-meteo.com/en/terms). [MIT](LICENSE) covers the application code.

[Product Manager Accelerator](https://www.linkedin.com/school/pmaccelerator/) supports product-management career development, coaching and leadership training.
