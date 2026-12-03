import { useState } from "react";
import { AnimatePresence, EASE_OUT, SPRING_SNAPPY, motion, useReducedMotion } from "../lib/motion";

const dayLabel = (iso, opts) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(undefined, { timeZone: "UTC", ...opts });

/**
 * Requests per day. Hovering/focusing a bar shows a tooltip that glides between bars (spring, so rapid
 * pointer movement retargets smoothly instead of restarting).
 */
export const DailyBars = ({ data }) => {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(null);
  const max = Math.max(1, ...data.map((d) => d.count));
  const total = data.reduce((n, d) => n + d.count, 0);
  const shown = active != null ? data[active] : null;
  const slot = 100 / data.length;

  return (
    <div className="chart">
      <div className="chart-head">
        <span className="chart-value">{total}</span>
        <span className="sub">requests in the last 14 days</span>
      </div>
      <div className="bars-wrap">
        <AnimatePresence>
          {shown && (
            <motion.div
              className="bar-tip"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, left: `${(active + 0.5) * slot}%` }}
              exit={{ opacity: 0 }}
              transition={{ left: reduce ? { duration: 0 } : SPRING_SNAPPY, opacity: { duration: 0.12, ease: EASE_OUT } }}
            >
              <strong>{shown.count}</strong> {dayLabel(shown.date, { weekday: "short", day: "numeric", month: "short" })}
            </motion.div>
          )}
        </AnimatePresence>
        <div className="bars" role="list" onMouseLeave={() => setActive(null)}>
          {data.map((d, i) => (
            <button
              key={d.date}
              role="listitem"
              className={`bar ${active === i ? "is-active" : ""} ${active != null && active !== i ? "is-dim" : ""}`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              aria-label={`${dayLabel(d.date, { day: "numeric", month: "short" })}: ${d.count}`}
            >
              <span className="bar-fill" style={{ height: `${Math.max(4, (d.count / max) * 100)}%`, animationDelay: `${i * 25}ms` }} />
              <span className="bar-label">{i % 2 === 0 || data.length <= 7 ? dayLabel(d.date, { day: "numeric" }) : ""}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/** Horizontal bars per department. data: [{ department, count }] */
export const DepartmentBars = ({ data }) => {
  const max = Math.max(1, ...data.map((d) => d.count));
  if (!data.length) return <p className="muted small">No requests yet.</p>;
  return (
    <ul className="hbars">
      {data.slice(0, 6).map((d, i) => (
        <li key={d.department}>
          <span className="hbar-label">{d.department}</span>
          <span className="hbar-track">
            <span className="hbar-fill" style={{ transform: `scaleX(${d.count / max})`, animationDelay: `${i * 60}ms` }} />
          </span>
          <span className="hbar-value">{d.count}</span>
        </li>
      ))}
    </ul>
  );
};

const STATUS_COLORS = { ACCEPTED: "var(--green)", PENDING: "var(--amber)", REJECTED: "var(--red)", CANCELLED: "var(--faint)" };
const STATUS_NAMES = { ACCEPTED: "Confirmed", PENDING: "Pending", REJECTED: "Declined", CANCELLED: "Cancelled" };

/** Donut of status split. Segments draw in on first render; legend hover isolates a segment. */
export const StatusDonut = ({ data }) => {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState(null);
  const entries = Object.entries(data);
  const total = entries.reduce((n, [, v]) => n + v, 0);
  const r = 52;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 140 140" className="donut" role="img" aria-label="Appointments by status">
        <circle cx="70" cy="70" r={r} fill="none" stroke="var(--bg-3)" strokeWidth="16" />
        {total > 0 &&
          entries.map(([key, value], i) => {
            const len = (value / total) * c;
            const start = offset;
            offset += len;
            return (
              <motion.circle
                key={key}
                cx="70"
                cy="70"
                r={r}
                fill="none"
                stroke={STATUS_COLORS[key]}
                strokeWidth={hover === key ? 20 : 16}
                strokeDashoffset={-start}
                transform="rotate(-90 70 70)"
                className="donut-seg"
                opacity={hover && hover !== key ? 0.3 : 1}
                initial={{ strokeDasharray: reduce ? `${len} ${c - len}` : `0 ${c}` }}
                animate={{ strokeDasharray: `${len} ${c - len}` }}
                transition={{ duration: 0.7, ease: [0.77, 0, 0.175, 1], delay: 0.1 + i * 0.08 }}
                onMouseEnter={() => setHover(key)}
                onMouseLeave={() => setHover(null)}
              />
            );
          })}
        <text x="70" y="66" textAnchor="middle" className="donut-num">{hover ? data[hover] : total}</text>
        <text x="70" y="84" textAnchor="middle" className="donut-cap">{hover ? STATUS_NAMES[hover] : "total"}</text>
      </svg>
      <ul className="legend">
        {entries.map(([key, value]) => (
          <li
            key={key}
            className={hover === key ? "is-active" : ""}
            onMouseEnter={() => setHover(key)}
            onMouseLeave={() => setHover(null)}
          >
            <span className="legend-dot" style={{ background: STATUS_COLORS[key] }} />
            <span>{STATUS_NAMES[key]}</span>
            <span className="legend-val">{total ? Math.round((value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
