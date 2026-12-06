# Architecture decisions

These are implementation decisions for the accepted plan. Part 1 supplies the
framework and tooling; business features are added at later commit checkpoints.

## One deployment, explicit frontend/backend boundaries

Next.js serves React pages and `/api` REST routes on the Node.js runtime.
Route handlers parse/validate input, delegate to services, and map errors to HTTP.
Components never connect directly to PostgreSQL or call third-party providers.

```mermaid
flowchart LR
  UI[React interface] --> API[Next.js REST endpoints]
  API --> V[Validation and services]
  V --> P[Provider adapters]
  P --> OM[Open-Meteo APIs]
  V --> R[Repository / Drizzle]
  R --> DB[(Supabase PostgreSQL)]
```

Target module boundaries:

- `src/app`: pages, layouts, and thin API route handlers.
- `src/components`: accessible interactive presentation.
- `src/lib`: shared types, validation, dates, units, and pure considerations rules.
- `src/server`: server-only provider adapters, services, database, and repositories.
- `drizzle`: reviewed schema migrations, introduced with Part 4.
- `tests`: cross-layer tests; unit tests may also sit beside their implementation.

Avoid an additional web server, monorepo tooling, authentication system, or message
queue: they add delivery work without helping this assessment's requirements.

## Supabase as PostgreSQL hosting

Supabase replaces Neon throughout the plan. Its dashboard helps inspect persisted
records, while SQL constraints and transactions demonstrate database engineering.
There is no Supabase browser SDK or Auth dependency.

Use the session pooler for deployed request handling with a small shared
postgres.js client (`max: 1`, `prepare: false`, `idle_timeout: 20`,
`max_lifetime: 600`, remote TLS). Supabase's current postgres.js guide warns that
transaction-pooler pipelining can hang or mismatch queries and has no working
driver toggle. Session pooling avoids that incompatibility while preserving the
chosen driver and transactional CRUD; bounded connections suit the small demo.
Use a session-pooler/direct URL for migrations. No schema mutations at application
startup or during `next build`. See [setup](setup.md) for provisioning steps.

Put application tables in a dedicated `weather` schema that is not exposed through
the Supabase Data API. Qualify tables explicitly rather than relying on persistent
session settings. The shared-record policy applies to our validated REST API;
it does not grant anonymous raw database access.

## Consistent snapshots

Store the original input and resolved location in `weather_requests`, and store
one metric temperature row per requested local calendar date in `daily_weather`.
Reads/exports use the database without consulting upstream APIs. Mutation services
retrieve and validate complete provider results before starting a short SQL
transaction. Update the parent and replace children atomically. Delete children
through a foreign key with `ON DELETE CASCADE`.

Do not implement arbitrary temperature editing; location/date changes regenerate
the snapshot. Record retrieval time and historical/recent/forecast provenance.

## Provider boundaries and failure isolation

Use fixed upstream hosts, bounded inputs, request timeouts, and at most one retry
for transient GET failures. Normalize provider payloads before returning them.
Cache weather for five minutes, AQI for fifteen minutes, and geocoding for 24 hours.
Preserve the original retrieval time in cached envelopes. Saved-request reads are
not cached across mutations. Do not use mock data as a production fallback.

Air quality is an independent request/panel; it must not block weather or saving
temperature records. Shared Zod schemas validate user inputs; provider schemas
validate external data. Never expose provider internals, stack traces, or secrets
in error responses.

## Dates and units

Treat `YYYY-MM-DD` as a calendar date rather than a browser-local timestamp.
Compute today using the destination IANA zone. Store daily dates as SQL `date`,
and retrieval/creation times as `timestamptz`. Storage is Celsius; presentation
defaults to Fahrenheit/mph with a persisted metric toggle.

Historical requests through today minus seven days use ERA5. The remainder uses
recent/forecast data. Merge and verify all requested dates before saving. Reject
missing temperature coverage rather than silently persisting incomplete records.

## Quality and release

Feature tests arrive with each feature. Unit tests isolate pure logic and provider
failures. Integration tests use real disposable PostgreSQL, not production. Browser
tests exercise user workflows with deterministic providers. Live provider and
deployment smoke checks are separate from deterministic CI.

The README must not claim completed assessments until all acceptance gates pass.
Keep setup, API examples, and known limitations current at each checkpoint.
