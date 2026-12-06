# Supabase and Vercel setup

Part 1 runs without credentials. Prepare these accounts before Part 4 so
persistence work is not delayed. No cloud projects have been provisioned by the
foundation, and no application has been deployed yet.

## Supabase

1. Create a free Supabase project for development and a separate project for
   production. Keep production free of automated test data. A disposable local/CI
   PostgreSQL instance will run integration tests; do not require a paid branch.
2. Save the database password privately. Open the project's **Connect** dialog.
3. Copy the **Session pooler** URL (port 5432) into `DATABASE_URL` in your local
   `.env.local`. Copy the host exactly, including its cluster index. URL-encode any
   password characters that are reserved in URLs.
4. Copy the **Session pooler** URL (port 5432) into `MIGRATION_DATABASE_URL`. It
   supports IPv4 and is suitable for migrations. A direct URL can also be used
   on an IPv6-capable network.
5. Part 4 will add the Drizzle schema and explicit migration commands. It will use
   a non-exposed `weather` schema, not direct anonymous access via Supabase's Data
   API. Do not manually create application tables before those migrations exist.

For Windows PowerShell, copy the template with:

```powershell
Copy-Item .env.example .env.local
```

Do not overwrite an existing `.env.local`. Never send connection strings in chat,
commit them, or prefix them with `NEXT_PUBLIC_`. No Supabase anon/service-role keys
are needed for the planned server-side PostgreSQL connection.

Runtime postgres.js settings for Part 4:

```ts
// Server-only module; initialize lazily and reuse per warm application instance.
postgres(databaseUrl, {
  max: 1,
  prepare: false,
  idle_timeout: 20,
  max_lifetime: 600,
  ssl: "require",
});
```

TLS is required for remote Supabase connections. An isolated loopback PostgreSQL
test instance may use non-TLS. Never disable certificate verification as a general
connection fix. Use qualified schema names and keep dependent writes inside a
single SQL transaction.

### Why session pooling for this driver?

Supabase recommends transaction pooling generally for serverless deployments, but
its current postgres.js guide documents pipelining incompatibility and warns that
there is no working driver option to disable it (`max_pipeline: 0` also breaks
transactions). Use the compatible session pooler with one connection per warm
instance and short idle/lifetime limits for this low-traffic assessment. Verify
concurrent operations against the actual project in Part 4. This trades some
connection efficiency for correctness without changing the selected driver.

Official references:
[database connections](https://supabase.com/docs/guides/database/connecting-to-postgres),
[postgres.js](https://supabase.com/docs/guides/database/postgres-js).

## Vercel

1. Connect your GitHub account and import `quangho1701/weather-app` after you have
   committed and pushed the intended milestone.
2. Choose the Next.js preset, repository root, and Node.js 24. Use `npm ci` to
   install, `npm run build` to build, and the default Next.js output handling.
3. At release, set production `DATABASE_URL` from the production Supabase project.
   Preview/development environments must point to development, not production.
4. Keep the migration URL local or in a narrowly scoped deployment job. Apply
   reviewed migrations explicitly before release. Do not run migrations as part
   of every Vercel preview build.
5. Test HTTPS geolocation, provider access, persistence across requests, CRUD,
   exports, and errors on the final public URL.

The foundation itself can build without any environment values. Deployment and
database verification belong to their later milestones, not this checkpoint.

Vercel Hobby is for personal/noncommercial projects. Supabase free projects can
pause after inactivity; check project health and restore a paused project before
recording or submitting the demo. Review current free-tier usage in both dashboards.

References: [Vercel Hobby](https://vercel.com/docs/plans/hobby),
[Supabase production checklist](https://supabase.com/docs/guides/deployment/going-into-prod).
