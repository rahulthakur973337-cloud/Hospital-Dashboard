import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useFetch } from "../lib/useFetch";
import { fullName, formatDate } from "../lib/format";
import { HOSPITAL_TZ, formatTime, hospitalDate } from "../lib/time";
import { useNow } from "../lib/ui";
import { ErrorBox, PageHeader, StatusBadge } from "../components/ui";
import { Modal } from "../lib/motion";

const START_HOUR = 7;
const END_HOUR = 21;
const HOUR_PX = 56;

const addDays = (iso, n) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

const mondayOf = (iso) => {
  const d = new Date(`${iso}T12:00:00Z`);
  const dow = (d.getUTCDay() + 6) % 7; // Monday = 0
  return addDays(iso, -dow);
};

// Wall-clock parts of an instant in the hospital timezone.
const partsFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: HOSPITAL_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const wallClock = (iso) => {
  const p = Object.fromEntries(partsFmt.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
};

const Week = () => {
  const [monday, setMonday] = useState(mondayOf(hospitalDate()));
  const [selected, setSelected] = useState(null);
  const { data, error, loading, reload } = useFetch(`/doctor/appointments?date=${monday}&days=7`, (d) => d.appointments);
  const now = useNow(60_000);
  const scroller = useRef(null);
  // Keep the last event so the dialog has content while it animates out
  const lastSelected = useRef(null);
  if (selected) lastSelected.current = selected;
  const ev = lastSelected.current;

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(monday, i)), [monday]);
  const today = hospitalDate();
  const nowWall = wallClock(new Date(now).toISOString());

  const byDay = useMemo(() => {
    const map = Object.fromEntries(days.map((d) => [d, []]));
    (data || []).forEach((a) => {
      const w = wallClock(a.startsAt);
      const end = wallClock(a.endsAt);
      if (map[w.date]) map[w.date].push({ ...a, top: w.minutes, height: Math.max(20, end.minutes - w.minutes) });
    });
    return map;
  }, [data, days]);

  // Start scrolled to 8:00
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = (8 - START_HOUR) * HOUR_PX;
  }, []);

  const rangeLabel = `${formatDate(days[0], { day: "numeric", month: "short" })} – ${formatDate(days[6], { day: "numeric", month: "short", year: "numeric" })}`;
  const total = data?.length || 0;

  return (
    <>
      <PageHeader
        title="This week"
        description={`${rangeLabel} · ${total} appointment${total === 1 ? "" : "s"}`}
        actions={
          <div className="date-nav">
            <button className="icon-btn" onClick={() => setMonday((m) => addDays(m, -7))} aria-label="Previous week"><ChevronLeft size={18} /></button>
            <button className="btn btn-ghost btn-sm" onClick={() => setMonday(mondayOf(hospitalDate()))}>Today</button>
            <button className="icon-btn" onClick={() => setMonday((m) => addDays(m, 7))} aria-label="Next week"><ChevronRight size={18} /></button>
          </div>
        }
      />

      {error && <ErrorBox message={error} onRetry={reload} />}

      <div className={`week ${loading ? "is-loading" : ""}`}>
        <div className="week-head">
          <span />
          {days.map((d) => (
            <div key={d} className={`week-day ${d === today ? "is-today" : ""}`}>
              <span>{formatDate(d, { weekday: "short" })}</span>
              <strong>{formatDate(d, { day: "numeric" })}</strong>
              {byDay[d].length > 0 && <span className="week-count">{byDay[d].length}</span>}
            </div>
          ))}
        </div>
        <div className="week-body" ref={scroller}>
          <div className="week-grid" style={{ height: (END_HOUR - START_HOUR) * HOUR_PX }}>
            <div className="week-hours">
              {Array.from({ length: END_HOUR - START_HOUR }, (_, i) => (
                <span key={i} style={{ top: i * HOUR_PX }}>{String(START_HOUR + i).padStart(2, "0")}:00</span>
              ))}
            </div>
            {days.map((d) => (
              <div key={d} className={`week-col ${d === today ? "is-today" : ""}`}>
                {d === today && nowWall.minutes >= START_HOUR * 60 && nowWall.minutes <= END_HOUR * 60 && (
                  <span className="now-line" style={{ top: ((nowWall.minutes - START_HOUR * 60) / 60) * HOUR_PX }} />
                )}
                {byDay[d].map((a) => (
                  <button
                    key={a.id}
                    className={`event status-${a.status.toLowerCase()} ${a.seenAt ? "is-seen" : ""}`}
                    style={{
                      top: ((a.top - START_HOUR * 60) / 60) * HOUR_PX,
                      height: (a.height / 60) * HOUR_PX - 3,
                    }}
                    onClick={() => setSelected(a)}
                  >
                    <strong>{formatTime(a.startsAt)}</strong> {fullName(a)}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} labelledBy="evt-title">
        {ev && (
          <>
            <div className="dialog-head">
              <h2 id="evt-title" className="h3">{fullName(ev)}</h2>
              <button className="icon-btn" onClick={() => setSelected(null)} aria-label="Close"><X size={18} /></button>
            </div>
            <dl className="visit-facts">
              <div><dt>When</dt><dd>{formatDate(wallClock(ev.startsAt).date, { weekday: "long", day: "numeric", month: "long" })}, {formatTime(ev.startsAt)}</dd></div>
              <div><dt>Status</dt><dd><StatusBadge status={ev.status} /></dd></div>
              <div><dt>Phone</dt><dd><a className="plain-link" href={`tel:${ev.phone}`}>{ev.phone}</a></dd></div>
              <div><dt>Patient type</dt><dd>{ev.hasVisited ? "Returning" : "New patient"}</dd></div>
            </dl>
            {ev.notes && <p className="patient-note-inline">“{ev.notes}”</p>}
            <p className="muted small">Open the Today view on this date to add notes and mark the visit as seen.</p>
          </>
        )}
      </Modal>
    </>
  );
};

export default Week;
