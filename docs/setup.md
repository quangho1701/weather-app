# PostgreSQL and deployment

## Development

Use an existing development Supabase project. Under Connect, copy the Session pooler URI on port 5432. Copy the host exactly, including its cluster index, and URL-encode reserved characters in the password. Set DATABASE_URL and MIGRATION_DATABASE_URL in .env.local. A direct connection can also be used for migrations if IPv6 is available.

Run `npm ci`, `npm run db:migrate`, then `npm run dev`. The reviewed SQL in [001_weather.sql](../drizzle/001_weather.sql) runs in a transaction and can be reapplied. It creates the weather schema, two tables, checks, foreign key and index. The migration role must be able to create schemas. Use the same role for initial development or grant the runtime role only schema usage and necessary table access. Keep the weather schema out of Supabase’s exposed Data API schemas.

Only the server accesses PostgreSQL. Keep credentials out of Git and NEXT_PUBLIC variables. Remote connections use TLS. For postgres.js, use one client connection per warm instance, a 20-second idle timeout, a 600-second lifetime and prepared statements disabled. Session pooling avoids the transaction-pooler pipelining limitation described in [Supabase’s driver guide](https://supabase.com/docs/guides/database/postgres-js). Monitor connection usage under load.

## Isolated test suite

Create an empty local PostgreSQL database called weatherwise_test. Set TEST_DATABASE_URL in the shell to its loopback URL. In PowerShell, run the following after replacing the example credentials.

```powershell
$env:TEST_DATABASE_URL = 'postgres://user:password@127.0.0.1:5432/weatherwise_test'
$env:MIGRATION_DATABASE_URL = $env:TEST_DATABASE_URL
npm run db:migrate
Remove-Item Env:MIGRATION_DATABASE_URL
npm test
npm run check
npx playwright install chromium
npm run test:e2e
```

The integration and browser suites accept only localhost or 127.0.0.1 with the exact test database name. Use a disposable database. CI creates PostgreSQL 17 for each run. The browser server alone preloads the provider stub. Normal dev and production servers always use live providers.

## Release

1. Apply the reviewed SQL to a separate intended production Supabase project using the migration command with its MIGRATION_DATABASE_URL in a trusted shell. Clear the variable afterward.
2. Import quangho1701/weather-app in Vercel with the Next.js preset, Node 24 and the repository root. Use npm ci and npm run build. Set only the production DATABASE_URL in Production. Use development credentials for Preview. No migrations run during builds.
3. Verify /api/health returns 200 and ready=true. Check the public HTTPS URL in a signed-out browser, allow and deny location, test search and air quality, then create, reopen, edit, export and remove a dedicated test report. Verify persistence after a restart. Check [Supabase project availability](https://supabase.com/docs/guides/deployment/going-into-prod) before the demo because free projects may pause.
4. Include the verified live URL and a viewable recording link in the submission. The assessment asks for a public repository and video. Hosting is an additional convenience.
