# WeatherWise working agreement

## User-controlled commit checkpoints

The user explicitly requires one milestone at a time. Implement the current
milestone, run its relevant checks, summarize the result and limitations, suggest
a commit message, then STOP. Do not stage, commit, push, or begin the next
milestone until the user says they have committed and wants to continue.
Never reset, discard, or overwrite unrelated user changes.

Current milestone and verification status live in `docs/progress.md`.
The accepted implementation contract lives in `docs/implementation-plan.md`.
Read both before continuing work. Supabase replaces all earlier Neon choices.

## Engineering rules

- React/Next.js and TypeScript frontend; explicit Node.js REST route handlers.
- Supabase PostgreSQL through server-side Drizzle and postgres.js. No browser
  database access, Supabase Auth, or exposed database credentials.
- Provider adapters, validation, services, and persistence stay separate from UI.
- Runtime weather must be real provider data. Fixtures belong only in tests.
- Shared saved records are intentional; do not introduce a login requirement.
- Keep location/date validation on the server as well as in forms.
- Use destination-local calendar dates, canonical metric storage, and explicit
  data timestamps/provenance. Never invent missing weather values.
- Use Supabase's session pooler with a bounded, short-idle postgres.js pool for
  runtime and migrations. Current Supabase docs flag postgres.js pipelining
  incompatibility with transaction pooling; do not assume a driver option fixes
  it. Require TLS for remote databases. See the documented compatibility decision.
- Keep `.env.local`, credentials, build output, and the assessment DOCX out of Git.
- Do not create infrastructure, billable services, or public demo records as a
  substitute for documenting prerequisites. Use only the user's intended projects.

## Verification

Run `npm run check` for each applicable milestone. Add feature-focused tests as
behavior is implemented. The foundation has test tooling but no test cases yet;
do not disguise an empty suite as a passing suite. Later database tests must use
an isolated test database, never production. Do not claim unrun checks passed.

No sub-agent delegation is requested by this file.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
