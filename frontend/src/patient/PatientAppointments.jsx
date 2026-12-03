import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Plus } from "lucide-react";
import { STATUS_LABEL } from "../lib/data";
import { formatDay, formatTime } from "../lib/time";
import { Segmented, timeUntil, useNow } from "../lib/ui";
import { usePatientAppointments } from "./usePatientAppointments";
import { AnimatePresence, EASE_OUT, SPRING, motion } from "../lib/motion";
import { RescheduleDialog, cancelAppointment } from "./AppointmentActions";

const PatientAppointments = () => {
  const { items, upcoming, past, cutoff, error, replace, canChange } = usePatientAppointments();
  const [tab, setTab] = useState("upcoming");
  const [moving, setMoving] = useState(null);
  const now = useNow();
  const list = tab === "upcoming" ? upcoming : past;

  return (
    <div className="stagger">
      <div className="page-head row">
        <div>
          <h1 className="h1">Appointments</h1>
          <p className="muted">Changes are possible online up to {cutoff} hours before.</p>
        </div>
        <Link to="/patient/book" className="btn btn-primary"><Plus size={16} /> New</Link>
      </div>

      <Segmented
        label="Filter"
        value={tab}
        onChange={setTab}
        options={[
          { value: "upcoming", label: "Upcoming", count: upcoming.length },
          { value: "past", label: "Past & cancelled", count: past.length },
        ]}
      />

      {error && <p className="error-text">{error}</p>}

      {items === null ? (
        <div className="skeleton" style={{ height: 180, marginTop: 16 }} />
      ) : list.length === 0 ? (
        <div className="empty" style={{ marginTop: 16 }}>
          <span className="empty-icon"><CalendarDays size={22} /></span>
          <strong>{tab === "upcoming" ? "Nothing booked" : "No past appointments"}</strong>
          {tab === "upcoming" && <Link to="/patient/book" className="btn btn-dark btn-sm">Book an appointment</Link>}
        </div>
      ) : (
        <ul className="appt-cards" key={tab}>
          {/* Cancelling slides the card out and lets the rest close the gap */}
          <AnimatePresence initial={true} mode="popLayout">
          {list.map((a, i) => (
            <motion.li
              key={a.id}
              layout
              className={`appt-card ${tab === "past" ? "is-past" : ""}`}
              initial={{ opacity: 0, transform: "translateY(8px)" }}
              animate={{ opacity: 1, transform: "translateY(0px)", transition: { duration: 0.3, ease: EASE_OUT, delay: Math.min(i, 5) * 0.04 } }}
              exit={{ opacity: 0, transform: "translateX(-24px)", transition: { duration: 0.2, ease: EASE_OUT } }}
              transition={SPRING}
            >
              <div className="appt-date">
                <span className="appt-day">{formatDay(a.startsAt)}</span>
                <span className="appt-month">{formatDay(a.startsAt, { month: "short" })}</span>
              </div>
              <div className="appt-body">
                <div className="appt-title-row">
                  <h2>{a.department}</h2>
                  <span className={`badge badge-${a.status.toLowerCase()}`}>{STATUS_LABEL[a.status]}</span>
                </div>
                <p className="muted">
                  Dr. {a.doctor.firstName} {a.doctor.lastName} · {formatDay(a.startsAt, { weekday: "long" })} {formatTime(a.startsAt)}
                  {tab === "upcoming" && <> · <strong>{timeUntil(a.startsAt, now)}</strong></>}
                </p>
                {tab === "upcoming" &&
                  (canChange(a) ? (
                    <div className="appt-actions">
                      <button className="btn btn-soft btn-sm" onClick={() => setMoving(a)}>Reschedule</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => cancelAppointment(a, replace)}>Cancel</button>
                    </div>
                  ) : (
                    <p className="faint small">Less than {cutoff} hours away. Call us to make changes.</p>
                  ))}
              </div>
            </motion.li>
          ))}
          </AnimatePresence>
        </ul>
      )}

      <RescheduleDialog
          appointment={moving}
          onClose={() => setMoving(null)}
          onDone={(u) => {
            replace(u);
            setMoving(null);
          }}
        />
    </div>
  );
};

export default PatientAppointments;
