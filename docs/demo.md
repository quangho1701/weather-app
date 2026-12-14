# Two-minute screen recording

Use the local app with a migrated development database or a verified public deployment. Close any credentials and unrelated windows. Record the browser and editor with your own narration.

| Time | What to show and explain |
| --- | --- |
| 0–25s | “I’m Quang Ho. I completed both full-stack assessments.” Search Indianapolis, choose Indiana from the alternatives and point out current conditions, local time and five daily forecasts. Switch units. |
| 25–45s | Demonstrate location permission or its fallback. Show current air quality and one suggestion alongside the measured value that triggered it. Explain why the separate AQI request can fail independently. |
| 45–75s | Choose a short range, save, reload, open the report, change its dates and download CSV. Show a stored row and confirm deletion. |
| 75–90s | Search a nonexistent place and show the recovery message. Show the date bounds or a rejected oversized range. |
| 90–120s | Open src/server/services/weather.ts, drizzle/001_weather.sql and src/server/db.ts. Explain the seven-day archive boundary, unique daily rows and atomic replacement. Show the passing CI run. |

## Interview prompts

- Why store snapshots? A forecast changes. A saved export should reflect exactly what the visitor requested at retrieval time.
- What happens if a provider omits a day? The service verifies coverage before starting a write. A database constraint failure rolls back the entire replacement.
- Why choose an explicit location? Several places can share a name. The server checks the chosen provider ID against the original search.
- What changes at higher traffic? Use shared caching and request limits, monitor database connections, and introduce ownership controls before storing private reports.

## Submission

Upload the 1–2 minute recording to Drive, YouTube or Vimeo and check access while signed out. Submit the public repository and viewable recording through the [assessment form](https://forms.gle/XfM3Xrzpo9sbHr4g8). Identify both assessments. The brief states seven days from receipt, or ten for dual-role applicants. Check the actual receipt date and contact the program if an extension is needed.
