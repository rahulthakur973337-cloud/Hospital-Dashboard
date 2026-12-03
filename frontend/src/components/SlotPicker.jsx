import { useEffect, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { api, errorMessage } from "../lib/api";
import { TZ_LABEL, nextDays } from "../lib/time";
import { AnimatePresence, EASE_OUT, NavPill, motion } from "../lib/motion";

const DAYS = nextDays(42);
const PAGE = 7;

/**
 * Pick a day, then an open time for one doctor.
 * @param {{ doctorId: string, value: string, onChange: (startsAt: string) => void, ignoreAppointmentId?: string }} props
 */
const SlotPicker = ({ doctorId, value, onChange, ignoreAppointmentId }) => {
  const pillId = useId();
  const [page, setPage] = useState(0);
  const [day, setDay] = useState(DAYS[0].iso);
  const [slots, setSlots] = useState(null);
  const [error, setError] = useState("");
  const request = useRef(0);

  useEffect(() => {
    if (!doctorId) return;
    const id = ++request.current;
    setSlots(null);
    setError("");
    api
      .get(`/doctors/${doctorId}/slots`, { params: { date: day, ignore: ignoreAppointmentId } })
      .then(({ data }) => id === request.current && setSlots(data.slots))
      .catch((err) => {
        if (id !== request.current) return;
        setError(errorMessage(err));
        setSlots([]);
      });
  }, [doctorId, day, ignoreAppointmentId]);

  const visible = DAYS.slice(page * PAGE, page * PAGE + PAGE);

  return (
    <div className="slot-picker">
      <div className="day-strip">
        <button
          type="button"
          className="strip-nav"
          onClick={() => setPage((p) => p - 1)}
          disabled={page === 0}
          aria-label="Earlier dates"
        >
          <ChevronLeft size={18} />
        </button>
        <motion.div
          key={page}
          className="days"
          role="radiogroup"
          aria-label="Day"
          initial={{ opacity: 0, transform: "translateX(12px)" }}
          animate={{ opacity: 1, transform: "translateX(0px)" }}
          transition={{ duration: 0.2, ease: EASE_OUT }}
        >
          {visible.map((d) => (
            <button
              type="button"
              key={d.iso}
              role="radio"
              aria-checked={day === d.iso}
              className="day pill-host"
              onClick={() => {
                setDay(d.iso);
                onChange("");
              }}
            >
              {day === d.iso && <NavPill id={`day-${pillId}`} className="day-pill" />}
              <span className="day-wd">{d.weekday}</span>
              <span className="day-num">{d.day}</span>
              <span className="day-mo">{d.month}</span>
            </button>
          ))}
        </motion.div>
        <button
          type="button"
          className="strip-nav"
          onClick={() => setPage((p) => p + 1)}
          disabled={(page + 1) * PAGE >= DAYS.length}
          aria-label="Later dates"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={`${day}-${slots === null ? "loading" : "ready"}`}
        className="slots"
        role="radiogroup"
        aria-label="Time"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15, ease: EASE_OUT }}
      >
        {slots === null ? (
          <>{Array.from({ length: 6 }, (_, i) => <span key={i} className="skeleton slot-skeleton" />)}</>
        ) : error ? (
          <p className="error-text small">{error}</p>
        ) : slots.length === 0 ? (
          <p className="muted small">No times available on this day. Try another date.</p>
        ) : (
          slots.map((s) => (
            <button
              type="button"
              key={s.startsAt}
              role="radio"
              aria-checked={value === s.startsAt}
              className="slot pill-host"
              onClick={() => onChange(s.startsAt)}
            >
              {value === s.startsAt && <NavPill id={`slot-${pillId}`} className="slot-pill" />}
              <span>{s.label}</span>
            </button>
          ))
        )}
      </motion.div>
      </AnimatePresence>
      <p className="field-hint">Times shown in {TZ_LABEL}.</p>
    </div>
  );
};

export default SlotPicker;
