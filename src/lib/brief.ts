import { temp, wind, day } from "./ui";
import type { ForecastDay } from "./weather-types";
export function brief(days: ForecastDay[], c: boolean) {
  const tips = new Map<string, string>();
  for (const d of days) {
    const label = day(d.date) + " · ";
    if ((d.precipitationProbability ?? 0) >= 50 && !tips.has("rain"))
      tips.set(
        "rain",
        label +
          d.precipitationProbability +
          "% precipitation chance. Pack a waterproof layer.",
      );
    if ((d.maximumWindKmh ?? 0) >= 30 && !tips.has("wind"))
      tips.set(
        "wind",
        label +
          "Winds up to " +
          wind(d.maximumWindKmh, c) +
          ". Choose a sheltered spot outdoors.",
      );
    if (d.minimumC !== null && d.minimumC < 10 && !tips.has("cold"))
      tips.set(
        "cold",
        label + "Low of " + temp(d.minimumC, c) + ". Bring an extra layer.",
      );
    if (d.maximumC !== null && d.maximumC >= 30 && !tips.has("heat"))
      tips.set(
        "heat",
        label +
          "High of " +
          temp(d.maximumC, c) +
          ". Plan for a hot afternoon.",
      );
  }
  return [...tips.values()];
}
