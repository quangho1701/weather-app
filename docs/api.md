# WeatherWise REST API

The search and weather endpoints run on Node.js. Successful responses are `{ "data": ... }`; errors
are `{ "error": { "code", "message", "fields"? } }`. All responses use
`Cache-Control: no-store` so coordinate URLs are not cached by the browser.
Provider results are cached internally with their original retrieval time.

## Search locations

`GET /api/locations?q=Indianapolis`

Accepts 2–120 trimmed characters. Cities/towns and postal codes use Open-Meteo
geocoding. Decimal `latitude, longitude` input is parsed directly. Zero and negative
coordinates are valid; latitude must be within -90..90 and longitude -180..180.
Leading zeroes in postal codes are preserved. No-match searches return 200 with an
empty list. This is a normal search outcome, not a provider error.

```json
{
  "data": {
    "locations": [{
      "input": { "kind": "place", "query": "Indianapolis", "id": 4259418 },
      "name": "Indianapolis, Indiana, United States",
      "latitude": 39.7684,
      "longitude": -86.1581,
      "timezone": "America/Indiana/Indianapolis"
    }]
  }
}
```

The example illustrates the shape; coordinates/results come from the provider.
Return up to ten choices, including region/country to disambiguate. The UI must
ask the visitor to choose; it must not assume the first result. Coordinate choices
have `input.kind = "coordinates"`, numeric latitude/longitude, and `timezone: null`
until weather retrieval resolves their time zone.

## Current weather and five-day forecast

Use the `input` returned by location search as query parameters:

```text
GET /api/weather?kind=place&query=Indianapolis&id=4259418
GET /api/weather?kind=coordinates&latitude=39.7684&longitude=-86.1581
```

Named inputs are re-resolved by original query and matched by provider ID. Unknown
IDs produce `LOCATION_NOT_FOUND` rather than falling back to another city. Extra,
duplicate, blank numeric, and out-of-range parameters are rejected. Client-supplied
time zones/display names are not accepted.

The `data` object contains:

| Field | Meaning |
| --- | --- |
| `location` | Input, display name, requested coordinates, resolved IANA time zone |
| `current.observedAtLocal` | Provider's local observation/model-valid time; interpret with `location.timezone`, not as UTC |
| `current.temperatureC`, `apparentTemperatureC` | Celsius, nullable when unavailable |
| `current.humidityPercent` | Percentage, nullable |
| `current.weatherCode` | WMO condition code, nullable |
| `current.windKmh` | km/h, nullable |
| `forecast` | Exactly five rows, today through today + 4 in the destination |
| `forecast[].date` | Local `YYYY-MM-DD` |
| `forecast[].minimumC`, `maximumC` | Daily low/high Celsius, nullable |
| `forecast[].weatherCode` | WMO condition code, nullable |
| `forecast[].precipitationProbability` | Maximum daily precipitation probability in percent, nullable |
| `forecast[].maximumWindKmh` | Daily maximum wind speed, nullable |
| `dateBounds` | `earliest`, `latest`, `maxDays`, `defaultStart`, `defaultEnd` |
| `retrievedAt` | UTC ISO time of the actual provider fetch, preserved on cache hits |
| `attribution` | Open-Meteo name and source URL |

Null measurements must display as unavailable, never as zero. Weather is model
data from Open-Meteo; a retrieval timestamp is not a weather-model publication
timestamp. Coordinate display names remain numeric; no reverse-geocoded city is
invented. At destination midnight a stale daily forecast is refreshed once.

## Internal temperature-range service

`getTemperatureRange(locationInput, { startDate, endDate })` supplies the create and update endpoints.

Validate real calendar dates, inclusive order, a maximum of 31 days, earliest
1940-01-01, and latest destination-today + 6. Named time zones come from geocoding;
coordinates use a small provider request to resolve their time zone. Current
weather availability is not required for historical retrieval.

Split at destination-today - 7: older dates use ERA5 archive data, later dates
use recent/forecast data. Merge ordered rows with `date`, `minimumC`, `maximumC`,
`meanC`, and `source` (`historical`, `recent-model`, or `forecast`). Every requested
day must have finite, coherent min/mean/max temperatures. Missing/duplicate dates,
misaligned arrays, null temperatures, and wrong time zones cause an error before
any future persistence. A range result's `retrievedAt` is the oldest constituent
fetch time, so cached segments never appear fresher than they are.

## Failures

| HTTP | Code | Meaning |
| --- | --- | --- |
| 400 | `INVALID_INPUT` | Missing, malformed, duplicate, extra, or invalid input; field errors when available |
| 400 | `INVALID_DATE_RANGE` | Internal range request exceeds date bounds or 31 days |
| 404 | `LOCATION_NOT_FOUND` | Selected ID cannot be validated against the search |
| 502 | `INVALID_PROVIDER_DATA` | Invalid JSON/schema or unexpected provider time zone |
| 502 | `INCOMPLETE_WEATHER` | Requested dates or temperatures are not fully available |
| 502 | `PROVIDER_UNAVAILABLE` | Network or upstream service failure |
| 503 | `PROVIDER_RATE_LIMITED` | Upstream throttled the request; retry later |
| 504 | `PROVIDER_TIMEOUT` | Upstream exceeded the time limit on both attempts |
| 500 | `INTERNAL_ERROR` | Unexpected internal error, with no raw exception/stack disclosure |

```json
{
  "error": {
    "code": "LOCATION_NOT_FOUND",
    "message": "That location is no longer in the search results. Search and select it again."
  }
}
```

Provider requests use fixed HTTPS endpoints, disallow redirects, and time out after
five seconds per attempt. Retry once for network/timeouts and upstream 5xx; do not
retry malformed output, 4xx, or throttling. Errors are not cached. The bounded
256-entry process-local cache uses five minutes for weather/range data and 24 hours
for geocoding. It is an optimization per warm process, not a distributed cache or
an application-wide rate limiter; cold starts and separate instances may refetch.

## Verification commands

```sh
npm test             # Deterministic validation, transport, service, and route tests
npm run check        # Lint, TypeScript, production build
npm run test:live    # Explicit real-provider smoke test, excluded from normal CI
```

The live smoke test searches a city/postal code, fetches current/five-day weather,
coordinates, a historical range, and a mixed archive/recent/forecast range. It can
fail during provider outages or rate limits; it never substitutes fixtures.

Provider contracts: [geocoding](https://open-meteo.com/en/docs/geocoding-api),
[forecast](https://open-meteo.com/en/docs),
[historical](https://open-meteo.com/en/docs/historical-weather-api).

## Saved requests and air quality

- GET /api/air-quality uses the same location query as /api/weather. Returns usAqi, pm25 (µg/m³), observedAtLocal, timezone and retrievedAt. Provider cache lifetime is 15 minutes.
- GET /api/health returns data.ready when the request table is accessible. A missing or inaccessible database returns 503 DATABASE_UNAVAILABLE.
- POST /api/weather-requests accepts application/json up to 4096 bytes. The body below creates a two-day snapshot and returns 201 with the saved object under data.

```json
{"input":{"kind":"place","query":"Indianapolis","id":4259418},"startDate":"2025-06-01","endDate":"2025-06-02"}
```

- GET /api/weather-requests?page=1 returns records, page and hasNext. Pages contain up to 20 summaries ordered by creation time and UUID, newest first.
- GET /api/weather-requests/{id} returns a UUID, input, resolved name and coordinates, timezone, startDate, endDate, createdAt, updatedAt, retrievedAt and daily rows. Reads never call weather providers.
- PATCH /api/weather-requests/{id} accepts any nonempty subset of the POST fields, for example `{"endDate":"2025-06-03"}`. The complete resulting range is validated and replaced within a transaction.
- DELETE /api/weather-requests/{id} returns 204. Daily rows cascade. Missing records return 404 NOT_FOUND and malformed IDs return 400.
- GET /api/weather-requests/{id}/export?format=csv or format=json downloads an attachment directly. Both contain Celsius values, provider, retrieval time and daily source. CSV quotes text and protects formula prefixes. JSON retains the original query.
