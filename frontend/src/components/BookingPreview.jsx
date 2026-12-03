import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, HeartPulse } from "lucide-react";
import { AnimatePresence, EASE_OUT, NavPill, motion, useReducedMotion } from "../lib/motion";

const TIMES = ["09:00", "09:20", "10:40", "11:00", "14:20", "15:40"];
const DAYS = [
  ["Mon", 24],
  ["Tue", 25],
  ["Wed", 26],
  ["Thu", 27],
];

/**
 * Hero explainer: a miniature slot picker that demonstrates booking on its own.
 * Purpose: explanation (marketing surface). It pauses while hovered so people can click a time.
 */
const BookingPreview = () => {
  const reduce = useReducedMotion();
  const [day, setDay] = useState(1);
  const [time, setTime] = useState(2);
  const [paused, setPaused] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    if (paused || reduce) return;
    let confirmTimer;
    const id = setInterval(() => {
      setConfirmed(false);
      setTime((t) => {
        const next = (t + 1) % TIMES.length;
        if (next === 0) setDay((d) => (d + 1) % DAYS.length);
        return next;
      });
      confirmTimer = setTimeout(() => setConfirmed(true), 1100);
    }, 2600);
    return () => {
      clearInterval(id);
      clearTimeout(confirmTimer);
    };
  }, [paused, reduce]);

  return (
    <div className="preview float" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="preview-head">
        <span className="preview-icon"><HeartPulse size={18} /></span>
        <div>
          <strong>Cardiology</strong>
          <span className="sub">Dr. Amara Okafor</span>
        </div>
        <span className="preview-live"><span className="dot-live" /> Live</span>
      </div>

      <div className="preview-days">
        {DAYS.map(([wd, n], i) => (
          <button key={n} className="preview-day pill-host" aria-pressed={day === i} onClick={() => setDay(i)}>
            {day === i && <NavPill id="preview-day" className="preview-pill dark" />}
            <span className="sub">{wd}</span>
            <strong>{n}</strong>
          </button>
        ))}
      </div>

      <div className="preview-times">
        {TIMES.map((t, i) => (
          <button key={t} className="preview-time pill-host" aria-pressed={time === i} onClick={() => setTime(i)}>
            {time === i && <NavPill id="preview-time" className="preview-pill accent" />}
            <span>{t}</span>
          </button>
        ))}
      </div>

      <Link to="/patient/book" className="preview-cta">
        <AnimatePresence mode="wait" initial={false}>
          {confirmed && !paused ? (
            <motion.span
              key="ok"
              className="preview-cta-inner ok"
              initial={{ opacity: 0, transform: "translateY(8px)" }}
              animate={{ opacity: 1, transform: "translateY(0px)" }}
              exit={{ opacity: 0, transform: "translateY(-8px)" }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
            >
              <Check size={16} strokeWidth={2.5} /> Requested for {DAYS[day][0]} {TIMES[time]}
            </motion.span>
          ) : (
            <motion.span
              key="go"
              className="preview-cta-inner"
              initial={{ opacity: 0, transform: "translateY(8px)" }}
              animate={{ opacity: 1, transform: "translateY(0px)" }}
              exit={{ opacity: 0, transform: "translateY(-8px)" }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
            >
              Book {DAYS[day][0]} at {TIMES[time]} <ArrowRight size={16} className="arrow" />
            </motion.span>
          )}
        </AnimatePresence>
      </Link>
    </div>
  );
};

export default BookingPreview;
