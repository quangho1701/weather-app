// Loaded only by the Playwright server. Block unexpected external traffic.
const original = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = new URL(input.url ?? input);
  if (["127.0.0.1", "localhost"].includes(url.hostname))
    return original(input, init);
  if (!url.hostname.endsWith(".open-meteo.com"))
    throw Error("Unexpected provider");
  const q = url.searchParams;
  if (url.hostname.startsWith("geocoding"))
    return Response.json({
      results: [
        {
          id: 1,
          name: q.get("name"),
          country: "US",
          latitude: 40,
          longitude: -86,
          timezone: "UTC",
        },
      ],
    });
  if (url.hostname.startsWith("air-quality"))
    return Response.json({
      timezone: "UTC",
      current: { time: "2026-12-14T12:00", us_aqi: 35, pm2_5: 4 },
    });
  const today = new Date().toISOString().slice(0, 10);
  const start = q.get("start_date") ?? today;
  const count = q.has("end_date")
    ? 1 + (Date.parse(q.get("end_date")) - Date.parse(start)) / 86400000
    : Number(q.get("forecast_days"));
  const time = Array.from({ length: count }, (_, i) =>
    new Date(Date.parse(start) + i * 86400000).toISOString().slice(0, 10),
  );
  const values = (n) => time.map(() => n);
  return Response.json({
    timezone: "UTC",
    current: {
      time: today + "T12:00",
      temperature_2m: 20,
      apparent_temperature: 21,
      weather_code: 0,
      wind_speed_10m: 12,
      relative_humidity_2m: 45,
    },
    daily: {
      time,
      temperature_2m_min: values(10),
      temperature_2m_mean: values(15),
      temperature_2m_max: values(20),
      weather_code: values(0),
      precipitation_probability_max: values(50),
      wind_speed_10m_max: values(10),
    },
  });
};
