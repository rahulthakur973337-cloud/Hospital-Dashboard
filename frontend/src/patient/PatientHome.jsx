import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarPlus, CalendarX2, Clock, Phone, Stethoscope, UserRound } from "lucide-react";
import { useSession } from "../lib/auth";
import { CONTACT, STATUS_LABEL } from "../lib/data";
import { formatDateTime, formatDay, formatTime } from "../lib/time";
import { timeUntil, useNow } from "../lib/ui";
import { usePatient } from "./PatientLayout";
import { usePatientAppointments } from "./usePatientAppointments";
import { RescheduleDialog, cancelAppointment } from "./AppointmentActions";
import { onSpotlightMove } from "../lib/motion";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

const PROFILE_FIELDS = [
  ["phone", "Phone"],
  ["dob", "Date of birth"],
  ["gender", "Sex"],
  ["address", "Address"],
];

const PatientHome = () => {
  const { user } = useSession();
  const { me } = usePatient();
  const { items, upcoming, replace, canChange } = usePatientAppointments();
  const [moving, setMoving] = useState(null);
  const now = useNow();
  const next = upcoming[0];

  const filled = me ? PROFILE_FIELDS.filter(([k]) => me[k]).length : 0;
  const pct = Math.round((filled / PROFILE_FIELDS.length) * 100);

  return (
    <div className="stagger">
      <div className="page-head">
        <h1 className="h1">{greeting()}, {user?.firstName || "there"}</h1>
        <p className="muted">Here&apos;s what&apos;s coming up.</p>
      </div>

      {items === null ? (
        <div className="skeleton" style={{ height: 200, borderRadius: 24 }} />
      ) : next ? (
        <section className="next-card">
          <div className="next-card-top">
            <span className="next-label">Next appointment</span>
            <span className={`badge badge-${next.status.toLowerCase()}`}>{STATUS_LABEL[next.status]}</span>
          </div>
          <div className="next-when">
            <div className="next-date">
              <span className="next-day">{formatDay(next.startsAt)}</span>
              <span className="next-month">{formatDay(next.startsAt, { month: "short" })}</span>
            </div>
            <div>
              <h2 className="next-title">{next.department}</h2>
              <p className="next-meta">
                <Stethoscope size={15} /> Dr. {next.doctor.firstName} {next.doctor.lastName}
              </p>
              <p className="next-meta">
                <Clock size={15} /> {formatDay(next.startsAt, { weekday: "long" })}, {formatTime(next.startsAt)} ·{" "}
                <strong>{timeUntil(next.startsAt, now)}</strong>
              </p>
            </div>
          </div>
          {canChange(next) && (
            <div className="next-actions">
              <button className="btn btn-soft btn-sm" onClick={() => setMoving(next)}>Reschedule</button>
              <button className="btn btn-ghost btn-sm" onClick={() => cancelAppointment(next, replace)}>
                <CalendarX2 size={15} /> Cancel
              </button>
            </div>
          )}
        </section>
      ) : (
        <section className="next-card is-empty">
          <div>
            <span className="next-label">No upcoming appointments</span>
            <h2 className="next-title">Need to see someone?</h2>
            <p className="muted">Pick a department and a time that suits you.</p>
          </div>
          <Link to="/patient/book" className="btn btn-primary">
            Book an appointment <ArrowRight size={16} className="arrow" />
          </Link>
        </section>
      )}

      <div className="quick-grid">
        <Link to="/patient/book" className="quick hover-lift spotlight" onPointerMove={onSpotlightMove}>
          <span className="quick-icon"><CalendarPlus size={20} /></span>
          <strong>New appointment</strong>
          <span className="sub">Real-time slots</span>
        </Link>
        <Link to="/patient/profile" className="quick hover-lift spotlight" onPointerMove={onSpotlightMove}>
          <span className="quick-icon violet"><UserRound size={20} /></span>
          <strong>My details</strong>
          <div className="meter" aria-label={`Profile ${pct}% complete`}>
            <span style={{ width: `${pct}%` }} />
          </div>
          <span className="sub">{pct === 100 ? "Complete" : `${pct}% complete`}</span>
        </Link>
        <a href={`tel:${CONTACT.phone}`} className="quick hover-lift spotlight" onPointerMove={onSpotlightMove}>
          <span className="quick-icon green"><Phone size={20} /></span>
          <strong>Call the hospital</strong>
          <span className="sub">{CONTACT.phone}</span>
        </a>
      </div>

      {upcoming.length > 1 && (
        <section>
          <div className="row-head">
            <h2 className="h3">Also coming up</h2>
            <Link to="/patient/appointments" className="text-link">See all</Link>
          </div>
          <ul className="mini-list">
            {upcoming.slice(1, 4).map((a) => (
              <li key={a.id}>
                <span className="strong">{formatDateTime(a.startsAt)}</span>
                <span className="muted">{a.department} · Dr. {a.doctor.lastName}</span>
                <span className={`badge badge-${a.status.toLowerCase()}`}>{STATUS_LABEL[a.status]}</span>
              </li>
            ))}
          </ul>
        </section>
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

export default PatientHome;
