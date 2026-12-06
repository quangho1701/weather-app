# WeatherWise

A full-stack weather application by **Quang Ho**, built for the PM Accelerator
internship assessment.

**Status: Part 2 weather backend implemented.** Assessments #1 and #2 are not yet
complete. Real location/current-weather/five-day APIs and a validated historical
temperature service are available; the frontend remains the construction screen
until Part 3. Live demo and video links will be added after release verification.

## Run locally

Install Node.js **24 LTS** with npm 11, then:

```sh
git clone https://github.com/quangho1701/weather-app.git
cd weather-app
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The foundation does not require
database credentials. Before persistence work, copy `.env.example` to `.env.local`
and follow [Supabase and deployment setup](docs/setup.md).

```sh
npm run check       # ESLint, generated Next.js types, TypeScript, production build
npm run build
npm start          # Serve the production build
```

`npm test` runs deterministic validation, provider, service, and API-route tests.
`npm run test:live` explicitly calls real Open-Meteo APIs; it is excluded from CI.
GitHub Actions checks lint, types, unit tests, and the production build. React
Testing Library and Playwright are configured for later UI features;
`npm run test:e2e` does not have browser test cases yet. No database is needed for
the implemented weather APIs or builds. See [API contracts and examples](docs/api.md).

## Stack

- Next.js App Router, React, TypeScript, Tailwind CSS, and Lucide icons.
- Explicit REST route handlers on Node.js, with Zod validation.
- Supabase PostgreSQL accessed only by the server through Drizzle and postgres.js.
- Open-Meteo geocoding, weather, historical weather, and air-quality APIs.
- GitHub Actions and planned Vercel Hobby deployment.

`package.json` and `package-lock.json` are the dependency manifests. No Python
or Java frontend is used.

## Assessment roadmap

| Requirement | Part | Status |
| --- | --- | --- |
| Project setup, CI, environment guidance, license | 1 | Implemented |
| Location search, current weather, date-range retrieval | 2 | Implemented and tested |
| Responsive UI, geolocation, five-day forecast, graceful errors | 3 | Planned |
| PostgreSQL persistence and CRUD REST endpoints | 4 | Planned |
| Saved-request UI and database-backed JSON/CSV export | 5 | Planned |
| Additional air-quality API, destination considerations, About | 6 | Planned |
| Complete tests, deployment, demo, submission documentation | 7 | Planned |

The five-day forecast, graceful errors, and extra API integration cover all
assessment **To Stand Apart** items. Implementation follows user-owned commit
checkpoints; see [progress](docs/progress.md).

## Architecture and scope

Read the [implementation contract](docs/implementation-plan.md) and
[architecture decisions](docs/architecture.md) for the API, schema, supported
inputs/date ranges, and transaction behavior. These describe the target system;
Parts 1 and 2 exist at this checkpoint.

The final app will provide Weather, Saved requests, and About views. Shared saved
records intentionally require no account. Supported location inputs are cities,
towns, postal codes, and coordinates. Date ranges will be limited to 31 days,
from 1940-01-01 through destination-today plus six days. Saved data will be a
snapshot, not automatically refreshed history.

## Sources and attribution

WeatherWise will display attribution alongside its live integrations:

- [Open-Meteo](https://open-meteo.com/) for weather, geocoding, and air quality.
- [GeoNames](https://www.geonames.org/) for geocoding source data.
- [Copernicus Atmosphere Monitoring Service](https://atmosphere.copernicus.eu/)
  for air-quality data; provider-specific attribution will accompany the panel.
- [PM Accelerator](https://www.linkedin.com/school/pmaccelerator/) for the
  assessment context and eventual About description.

Open-Meteo's free service is for noncommercial use and has rate limits; see its
[terms](https://open-meteo.com/en/terms). The application code uses the
[MIT license](LICENSE); external data retains its own terms and attribution.
