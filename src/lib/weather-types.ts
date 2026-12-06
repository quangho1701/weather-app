import type { LocationInput } from "./validation";
export interface LocationChoice {
  input: LocationInput;
  name: string;
  latitude: number;
  longitude: number;
  timezone: string | null;
}
export interface TemperatureDay {
  date: string;
  minimumC: number;
  maximumC: number;
  meanC: number;
  source: "historical" | "recent-model" | "forecast";
}
export interface ForecastDay {
  date: string;
  minimumC: number | null;
  maximumC: number | null;
  weatherCode: number | null;
  precipitationProbability: number | null;
  maximumWindKmh: number | null;
}
