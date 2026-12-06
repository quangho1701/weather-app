# Accepted implementation contract

Build WeatherWise for Quang Ho's PM Accelerator full-stack assessment. Complete
both assessments, every "To Stand Apart" requirement, live air quality, and
useful destination considerations. The target is a complete, explainable public
demo. This document preserves the accepted plan across implementation sessions.

## Workflow and stack

The user subsequently authorized agent commits/pushes starting with Part 2 and
continuous implementation of all remaining parts. Verify each meaningful milestone,
commit and push it, then continue without waiting for commit approval.
See `progress.md` for the current checkpoint and commit suggestions.

Use Next.js/React/TypeScript/Tailwind/Lucide; explicit Node REST handlers; Zod;
Supabase PostgreSQL with Drizzle and postgres.js; Vitest/Testing Library/Playwright;
GitHub Actions and Vercel Hobby. Use stable locked versions and Node 24/npm 11.
No Python/Java frontend. Supabase supersedes Neon in every earlier plan reference.
Follow `setup.md` for the verified driver/pooler compatibility decision. Migration
tooling is installed in Part 4; audit it before use (the initial drizzle-kit stable
release pulled vulnerable legacy esbuild development dependencies).

## Public API contract

| Method | Endpoint | Behavior |
| --- | --- | --- |
| GET | `/api/locations?q=...` | Normalized geocoding choices |
| GET | `/api/weather?...` | Current conditions, five daily forecasts, canonical location, date bounds |
| GET | `/api/air-quality?...` | Current US AQI and PM2.5 with timestamp |
| POST | `/api/weather-requests` | Retrieve and persist validated location/date-range temperatures |
| GET | `/api/weather-requests?page=...` | Newest-first summaries, 20 per page |
| GET | `/api/weather-requests/{id}` | Persisted request with daily rows |
| PATCH | `/api/weather-requests/{id}` | Validate/retrieve/atomically replace location and/or range |
| DELETE | `/api/weather-requests/{id}` | Delete request and dependent rows |
| GET | `/api/weather-requests/{id}/export?format=json\|csv` | Export persisted data |
| GET | `/api/health` | Minimal app/database readiness, no secrets |

Location input is a discriminated union of a named geocoding selection (original
query plus provider ID) or numeric coordinates. Revalidate named selections on
the server; do not trust client place names/time zones. Reject nonfinite and
out-of-bounds coordinates. Fixed upstream URLs; bounded strings and payloads.

Errors have stable code, readable message, optional field errors. HTTP: 201 create,
204 delete, 400 invalid input, 404 absent record, 502/503/504 upstream/service
failures. Keep routes thin and document final concrete payload examples as added.

## Weather and date logic

- Open-Meteo geocoding supports cities/towns and postal codes. Show region/country
  choices; never silently take the first ambiguous result. No landmark claims.
- Current weather shows temperature, apparent temperature, humidity, wind,
  conditions, source time, and destination-local time.
- Five-day forecast means today plus the next four days, with condition icons,
  high/low temperature, rain probability, and wind as available.
- Geolocation is user-triggered; denied permission/unavailable position retains
  manual search. Coordinates need no invented city name.
- Dates are validated ISO calendar dates, start <= end, maximum 31 inclusive days,
  1940-01-01 through destination-today + 6. Default today through today + 4.
- Historical dates through today - 7 use ERA5 archive data. Later dates use the
  recent/forecast endpoint. Split crossing ranges and merge in calendar order.
- Require exactly one daily min/max/mean temperature row per requested day.
  Reject missing coverage with a helpful error and no database write. Preserve
  null optional weather values as unavailable; never fabricate a temperature.
- Handle date-only values independently of browser UTC offsets; compute today
  in the resolved IANA zone and test daylight-saving boundaries.
- Store Celsius; default presentation is Fahrenheit/mph with metric toggle saved
  locally. Evaluate insight thresholds before display-unit conversion.

## Persistence and user flows

`weather_requests`: UUID, original location input, resolved display name,
coordinates, IANA time zone, start/end dates, created/updated/retrieved timestamps.
`daily_weather`: request foreign key, local calendar date, min/max/mean Celsius,
source classification (historical, recent model data, forecast).

Use unique (request ID, date), cascading foreign key, date-order constraints,
and newest-first index. Use a non-exposed `weather` schema on Supabase.

Fetch/validate before opening a short transaction. Insert parent and children
atomically. Update the parent and replace children atomically; preserve original
record on any failure. Allow changing location/date range, not arbitrary imported
temperatures. Reads and exports use saved snapshots without provider calls.

Saved requests use a desktop table/mobile cards and detail pages. Editing is
prefilled and explains re-fetching. Changing location requires a valid selection.
Confirm deletion using location/range; disable duplicate pending mutations and
refresh affected views. Handle concurrently deleted records. Shared demo records
need no login; disclose that all visitors can view/edit/delete them.

Exports: JSON metadata plus daily records; CSV one row per day with location,
units, provenance, and retrieval time. Correctly escape quotes/newlines/commas,
neutralize formula-leading text, and use download headers/descriptive filenames.

## Additional API and considerations

Air quality is the assessment's additional API integration; Google Maps/YouTube
are optional examples and are outside this scope. Show current US AQI and PM2.5
with units/source/time. Load independently so failure cannot block weather or
saved temperature requests. Never present current AQI as historical trip data.

Things to consider: rain probability >= 50% suggests rain protection; daily max
wind >= 30 km/h flags wind; min temperature < 10 C suggests a layer; max >= 30 C
flags a hot afternoon. Each message includes day and supporting value. Otherwise
show a neutral available-forecast summary. Use deterministic rules, not a chatbot
or claimed AI predictions.

## Interface and resilience

Final destinations: Weather, Saved requests, About. Light layout, deep-blue text,
teal accents, legible type, responsive grids, and useful icons. Main dashboard:
search/geolocation, current conditions, forecast, air quality/considerations,
and date-range save form. Empty state provides examples that fetch real data.

Debounce searches and cancel old requests. Accessible keyboard comboboxes,
dialogs/focus, forms, labels, status announcements, loading skeletons, sufficient
contrast, and visible focus. Verify 375/768/1440 widths and no horizontal overflow.
No status depends only on color or icon shape.

Cover no location match, geolocation denial, invalid dates, provider timeout,
database outage, and retry with retained input. Use short provider timeouts and
one retry at most for transient reads. Cache weather 5 minutes, AQI 15 minutes,
geocoding 24 hours; preserve actual retrieval time. Never silently swap in fixture
data. Keep credentials server-side and avoid logging precise device coordinates.

## Milestone acceptance

1. Foundation: repository/remote, app shell, dependencies/scripts, environment
   template, architecture/setup docs, MIT, CI; verify dev, lint, types, build.
2. Weather backend: location and weather adapters/APIs, date split/merge, errors;
   live probes and unit tests for ambiguity, invalid dates, missing data/failures.
3. Weather frontend: search, geolocation, current/five-day forecast, units,
   responsive and failure states; browser search-to-forecast verification.
4. Persistence: schema/migrations/repository/CRUD; real isolated PostgreSQL tests,
   rollback and persistence after restart; verify actual Supabase compatibility.
5. Saved UI/export: complete create/read/edit/delete/export workflow; match
   downloaded data to stored rows.
6. Air quality/polish: independent API panel, deterministic considerations,
   author/About, attribution, accessibility; partial failure verification.
7. Release: complete tests, deployment config, production checks, README,
   screenshots, API docs, coverage matrix, demo and interview notes. User commits
   and pushes; verify deployed commit and URL. No automatic submissions.

## Tests and submission

Tests arrive with each feature. Unit scenarios include empty/ambiguous searches,
postal/coordinate parsing, impossible dates, leap days, one-day and 31/32-day
ranges, destination day differences/DST, all date-source combinations, null/malformed
provider responses, timeouts/throttling, units, and threshold boundaries.

Real database tests cover complete creation, provider-independent reads, atomic
replacement/rollback, cascade deletion, IDs/missing records/pagination, and safe
exports. Browser tests cover search/forecast, geolocation allow/deny, CRUD/export
after reload, independent provider failures, keyboard/dialog/mobile behavior,
and rapid-search stale-response races. CI uses deterministic mocked providers and
disposable PostgreSQL; live smoke checks remain separate.

Deploy on Vercel with production Supabase credentials as secrets; explicitly apply
migrations, then verify public HTTPS access/geolocation, real providers, durable
CRUD/export after restart, no exposed credentials, and clean-clone setup. Never
claim zero downtime or unmeasured speed; document free-tier dependencies/pausing.

At completion, lead README with "Completed Tech Assessments #1 and #2 — Full
Stack". Until verified, keep status honest. Include live/video links, screenshots,
requirement matrix, dependency/setup/migration/run/test commands, architecture,
API examples, dates/inputs/snapshots/shared records, attribution, and tradeoffs.

Show "Built by Quang Ho". About paraphrases PM Accelerator's official LinkedIn
description: career development, PM skills, and leadership growth; link
https://www.linkedin.com/school/pmaccelerator/. Credit Open-Meteo, GeoNames, and
applicable CAMS providers. Retain external data terms independently of MIT code.

Prepare a two-minute demo: 0:00-0:25 search/current/forecast; 0:25-0:45 location/AQI/
considerations; 0:45-1:15 CRUD/export; 1:15-1:30 graceful error; 1:30-2:00 API,
relational data, atomic updates, and tests. User records/submits repo/video links.
Interview notes explain boundaries, validation, historical/forecast routing,
snapshots, and partial failures. Final handoff reports verified requirements,
checks, deployment URL, and remaining limits.

Out of scope: login, interactive maps, YouTube, elaborate animation, extra export
formats, and AI chat. Preserve the required features rather than expanding scope.
