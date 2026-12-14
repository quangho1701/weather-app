import { useRef, useState, useId, useEffect } from "react";
import { LocateFixed, Search, MapPin } from "lucide-react";
import { api } from "@/lib/ui";
import type { LocationChoice } from "@/lib/weather-types";
import type { LocationInput } from "@/lib/validation";
export function Finder({
  select,
  examples = false,
}: {
  select: (i: LocationInput) => void;
  examples?: boolean;
}) {
  const [q, set] = useState(""),
    [items, list] = useState<LocationChoice[]>([]),
    [msg, say] = useState(""),
    [index, mark] = useState(-1);
  const id = useId(),
    seq = useRef(0),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    ctrl = useRef<AbortController | null>(null),
    field = useRef<HTMLInputElement>(null);
  function reset() {
    clearTimeout(timer.current);
    ctrl.current?.abort();
    list([]);
    mark(-1);
    say("");
    return ++seq.current;
  }
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      ctrl.current?.abort();
      seq.current++;
    },
    [],
  );
  function search(text: string, delay = 300) {
    const current = reset();
    set(text);
    if (text.trim().length < 2) {
      say("Enter at least two characters.");
      return;
    }
    say("Searching…");
    timer.current = setTimeout(async () => {
      ctrl.current = new AbortController();
      try {
        const { locations } = await api<{ locations: LocationChoice[] }>(
          "/api/locations?q=" + encodeURIComponent(text.trim()),
          { signal: ctrl.current.signal },
        );
        if (current !== seq.current) return;
        list(locations);
        say(
          locations.length
            ? "Choose a location below."
            : "No places found. Try adding a region or country.",
        );
      } catch {
        if (current === seq.current)
          say("Search failed. Check the coordinates or retry with Search.");
      }
    }, delay);
  }
  function pick(choice: LocationChoice) {
    reset();
    set(choice.name);
    select(choice.input);
  }
  function locate() {
    const current = reset();
    say("Finding your location…");
    if (!navigator.geolocation)
      return say("Location unavailable. Search manually.");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (current !== seq.current) return;
        set("Current location");
        say("");
        select({
          kind: "coordinates",
          latitude: coords.latitude,
          longitude: coords.longitude,
        });
      },
      (e) => {
        if (current === seq.current)
          say(
            e.code === 1
              ? "Location access denied. Search manually instead."
              : "Location unavailable. Search manually or retry.",
          );
      },
      { timeout: 10000 },
    );
  }
  return (
    <div className="finder">
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          if (items[index]) pick(items[index]);
          else {
            field.current?.focus();
            search(q, 0);
          }
        }}
      >
        <div className="field">
          <Search />
          <input
            ref={field}
            aria-label="Search location"
            placeholder="City, ZIP code or coordinates"
            maxLength={120}
            autoComplete="off"
            role="combobox"
            aria-expanded={!!items.length}
            aria-controls={id}
            aria-autocomplete="list"
            aria-activedescendant={index < 0 ? undefined : id + index}
            value={q}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" || e.key === "Tab") reset();
              if (items.length && ["ArrowDown", "ArrowUp"].includes(e.key)) {
                e.preventDefault();
                const next =
                  e.key === "ArrowDown"
                    ? (index + 1) % items.length
                    : index <= 0
                      ? items.length - 1
                      : index - 1;
                mark(next);
                document
                  .getElementById(id + next)
                  ?.scrollIntoView({ block: "nearest" });
              }
            }}
          />
          <button className="primary">Search</button>
        </div>
        <button type="button" onClick={locate}>
          <LocateFixed />
          Use my location
        </button>
      </form>
      <div role="status">{msg}</div>
      <ul role="listbox" aria-label="Locations" id={id}>
        {items.map((item, i) => (
          <li
            key={i}
            id={id + i}
            role="option"
            aria-selected={index === i}
            onClick={() => pick(item)}
          >
            <MapPin />
            {item.name}{" "}
            <small>
              {item.latitude.toFixed(2)}, {item.longitude.toFixed(2)}
            </small>
          </li>
        ))}
      </ul>
      {examples && (
        <div className="chips">
          Try{" "}
          {["Indianapolis", "Tokyo", "Ho Chi Minh City"].map((name) => (
            <button
              key={name}
              onClick={() => {
                field.current?.focus();
                search(name, 0);
              }}
            >
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
