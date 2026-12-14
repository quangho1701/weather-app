"use client";
import { useState, useEffect, useRef } from "react";
import { api, temp, query, type Weather } from "@/lib/ui";
import type { Summary, Snapshot } from "@/lib/records";
import { dateBounds, localToday, validateRange } from "@/lib/dates";
import { Finder } from "./search";
const base = "/api/weather-requests";
function Form({
  record,
  weather,
  done,
}: {
  record?: Snapshot;
  weather?: Weather;
  done: (r: Snapshot) => void;
}) {
  const [place, choose] = useState(weather?.location ?? record!),
    [startDate, start] = useState(
      record?.startDate ?? weather!.dateBounds.defaultStart,
    ),
    [endDate, end] = useState(
      record?.endDate ?? weather!.dateBounds.defaultEnd,
    ),
    [error, say] = useState(""),
    [busy, wait] = useState(false);
  const today = localToday(place.timezone),
    bounds = dateBounds(today);
  return (
    <div className="panel">
      <h3>{record ? "Edit request" : "Save a temperature report"}</h3>
      {record && (
        <>
          <p>
            Choose a new location below or keep the current one. Saving replaces
            this snapshot with newly retrieved data.
          </p>
          <Finder
            select={async (input) => {
              wait(true);
              try {
                choose(
                  (await api<Weather>("/api/weather?" + query(input))).location,
                );
                say("");
              } catch (e) {
                say((e as Error).message);
              } finally {
                wait(false);
              }
            }}
          />
        </>
      )}
      <p>
        <b>{place.name}</b>
      </p>
      <p>
        Shared demo. Anyone can view, edit or delete saved locations and
        coordinates.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const dates = validateRangeSafe();
          if (!dates) {
            say(
              "Enter valid dates in order, up to 31 days within the supported range.",
            );
            return;
          }
          wait(true);
          say("");
          try {
            done(
              await api<Snapshot>(record ? base + "/" + record.id : base, {
                method: record ? "PATCH" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  input: place.input,
                  startDate,
                  endDate,
                }),
              }),
            );
          } catch (e) {
            say((e as Error).message);
          } finally {
            wait(false);
          }
          function validateRangeSafe() {
            try {
              return validateRange({ startDate, endDate }, today).valid;
            } catch {
              return false;
            }
          }
        }}
      >
        <div className="actions">
          <label>
            Start date
            <input
              type="date"
              required
              min={bounds.earliest}
              max={bounds.latest}
              value={startDate}
              onChange={(e) => start(e.target.value)}
            />
          </label>
          <label>
            End date
            <input
              type="date"
              required
              min={startDate || bounds.earliest}
              max={bounds.latest}
              value={endDate}
              onChange={(e) => end(e.target.value)}
            />
          </label>
          <button className="primary" disabled={busy}>
            {busy ? "Loading…" : record ? "Save changes" : "Save request"}
          </button>
        </div>
        <small>
          Up to 31 days · {bounds.earliest} to {bounds.latest} ·{" "}
          {place.timezone}
        </small>
        {error && <p role="alert">{error}</p>}
      </form>
    </div>
  );
}
function Detail({
  item,
  c,
  close,
}: {
  item: Snapshot;
  c: boolean;
  close: (deleted: boolean) => void;
}) {
  const [r, set] = useState(item),
    [edit, toggle] = useState(false),
    [error, say] = useState(""),
    [busy, wait] = useState(false),
    [msg, notify] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  async function download(format: string) {
    try {
      const res = await fetch(base + "/" + r.id + "/export?format=" + format);
      if (!res.ok)
        throw Error("Export unavailable. Reload saved requests and try again.");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await res.blob());
      a.download = "weather-" + r.startDate + "-" + r.id + "." + format;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch (e) {
      say((e as Error).message);
    }
  }
  return (
    <section className="panel">
      <h3>{r.name}</h3>
      <small>
        {r.startDate} – {r.endDate} · {r.timezone} · Retrieved{" "}
        {new Date(r.retrievedAt).toLocaleString()} · Open-Meteo
      </small>
      <div className="actions">
        <button onClick={() => toggle(!edit)}>
          {edit ? "Cancel edit" : "Edit"}
        </button>
        {["csv", "json"].map((f) => (
          <button key={f} onClick={() => download(f)}>
            Download {f.toUpperCase()}
          </button>
        ))}
        <button onClick={() => dialog.current?.showModal()}>Delete</button>
        <button onClick={() => close(false)}>Back to list</button>
      </div>
      <div role="status">{msg}</div>
      {error && <p role="alert">{error}</p>}
      {edit && (
        <Form
          record={r}
          done={(next) => {
            set(next);
            toggle(false);
            notify("Changes saved.");
          }}
        />
      )}
      <div className="scroll">
        <table>
          <caption>Daily temperatures in °{c ? "C" : "F"}</caption>
          <thead>
            <tr>
              {["Date", "Low", "Mean", "High", "Source"].map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {r.daily.map((d) => (
              <tr key={d.date}>
                <td>{d.date}</td>
                <td>{temp(d.minimumC, c)}</td>
                <td>{temp(d.meanC, c)}</td>
                <td>{temp(d.maximumC, c)}</td>
                <td>{d.source}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dialog ref={dialog} aria-label="Confirm deletion">
        <h3>Delete {r.name}?</h3>
        <p>
          {r.startDate} – {r.endDate}. This removes the report for everyone.
        </p>
        <div className="actions">
          <button disabled={busy} onClick={() => dialog.current?.close()}>
            Cancel
          </button>
          <button
            disabled={busy}
            onClick={async () => {
              wait(true);
              try {
                await api(base + "/" + r.id, { method: "DELETE" });
                close(true);
              } catch (e) {
                dialog.current?.close();
                say((e as Error).message);
              } finally {
                wait(false);
              }
            }}
          >
            Confirm delete
          </button>
        </div>
      </dialog>
    </section>
  );
}
export function Records({ weather, c }: { weather?: Weather; c: boolean }) {
  const [item, set] = useState<Snapshot>(),
    [page, go] = useState(1),
    [version, reload] = useState(0),
    [result, list] = useState<{ records: Summary[]; hasNext: boolean }>(),
    [error, say] = useState(""),
    [msg, notify] = useState("");
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    if (item) return;
    const ctrl = new AbortController();
    api<{ records: Summary[]; hasNext: boolean }>(base + "?page=" + page, {
      signal: ctrl.signal,
    })
      .then((data) => {
        if (!ctrl.signal.aborted) {
          list(data);
          say("");
        }
      })
      .catch((e) => {
        if (!ctrl.signal.aborted) say(e.message);
      });
    return () => ctrl.abort();
  }, [page, version, item]);
  function update(n: number) {
    set(undefined);
    go(n);
    list(undefined);
    say("");
    reload((v) => v + 1);
  }
  return (
    <>
      {weather && (
        <Form
          key={query(weather.location.input)}
          weather={weather}
          done={(r) => {
            notify("Request saved.");
            say("");
            set(r);
            section.current?.scrollIntoView();
          }}
        />
      )}
      <section ref={section} id="saved">
        <h2>Saved requests</h2>
        <p>
          Public snapshots · Everyone can view, edit and delete these reports.
        </p>
        <div role="status">{msg}</div>
        {error && (
          <p role="alert">
            {error} <button onClick={() => update(page)}>Retry</button>
          </p>
        )}
        {item ? (
          <Detail
            key={item.id}
            item={item}
            c={c}
            close={(deleted) => {
              notify(deleted ? "Request deleted." : "");
              update(1);
            }}
          />
        ) : result ? (
          <>
            <div className="history">
              {result.records.map((r) => (
                <div className="record" key={r.id}>
                  <b>{r.name}</b>
                  <span>
                    {r.startDate} – {r.endDate}
                  </span>
                  <small>Saved {new Date(r.createdAt).toLocaleString()}</small>
                  <button
                    onClick={async () => {
                      try {
                        set(await api<Snapshot>(base + "/" + r.id));
                        notify("");
                        say("");
                      } catch (e) {
                        say((e as Error).message);
                      }
                    }}
                  >
                    View report
                  </button>
                </div>
              ))}
            </div>
            {!result.records.length && (
              <p>No reports here yet. Select a location above to save one.</p>
            )}
            <div className="actions">
              {page > 1 && (
                <button onClick={() => update(page - 1)}>Previous</button>
              )}
              {result.hasNext && (
                <button onClick={() => update(page + 1)}>Next page</button>
              )}
            </div>
          </>
        ) : (
          !error && <p>Loading requests…</p>
        )}
      </section>
    </>
  );
}
