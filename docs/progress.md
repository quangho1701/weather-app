# Assessment verification

Checked against the AI Engineer Intern weather assessment on December 14, 2026. Both engineering assessments are implemented. The weather dashboard is live on Vercel. Supabase persistence is live. The candidate recording remains open.

| Requirement | Evidence |
| --- | --- |
| Part 1 · Reproducible JS project | Node 24, npm lockfile, MIT license, README and public GitHub repository |
| Part 2 · Real external data | Live city, postal code, coordinates, current weather, five days, archive and mixed date-range checks |
| Part 3 · Web-first responsive frontend | React, TypeScript, keyboard search, icon labels, unit toggle and geolocation. Chrome checks at 375, 768 and 1440 pixels |
| Frontend standout | Five destination-local days. Automated denial, timeout/retry, empty result, malformed data and stale-response checks |
| Part 4 · Validated CRUD | Local PostgreSQL 17 integration tests with 21 records, pagination, failed replacement rollback, successful edit and repeated delete |
| Part 5 · Saved data and export | Browser save, reload, reopen, date edit, CSV and JSON downloads, cancel and confirm deletion. Stored snapshots use a separate schema and foreign-key cascade |
| Part 6 · Backend standout | Current air quality and PM2.5 via a separate API. Live panel checked and simulated outage leaves the save action available. Additional APIs are alternatives under section 2.2 |
| Author and program | Quang Ho and a linked description of Product Manager Accelerator appear under About |
| Part 7 · Quality | Local lint, typecheck and production build passed. 73 unit/integration tests, five Playwright tests and one opt-in live smoke test passed. GitHub Actions repeats deterministic checks using PostgreSQL |
| Submission | Public repo, dependency manifests, setup, architecture, API examples, screenshots and demo guide included. Candidate recording URL and form submission are outstanding |

The local production build was tested with real Open-Meteo services and an isolated database. On December 14, anonymous HTTPS requests to [Vercel](https://weatherwise-quangho.vercel.app) returned 200 for the home page, Indianapolis search, current weather with five daily rows and air quality. After migration, the production health check returned 200. A temporary Indianapolis snapshot passed creation, listing, retrieval, date editing and JSON/CSV export checks. Deletion returned 204 and the subsequent read returned 404. Shared snapshots are intentionally public. Avoid saving private coordinates. Provider caching is per warm server instance and free services may throttle or pause.
