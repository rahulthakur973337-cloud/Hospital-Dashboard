import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CalendarClock, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { api, errorMessage } from "../lib/api";
import { useAdmin } from "../lib/auth";
import { useFetch } from "../lib/useFetch";
import { formatDate, fullName } from "../lib/format";
import { formatDay, formatTime, hospitalDate } from "../lib/time";
import { Empty, ErrorBox, PageHeader, StatusBadge, TableSkeleton } from "../components/ui";
import { AnimatePresence, Collapse, EASE_OUT, motion } from "../lib/motion";

const shiftDate = (iso, days) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

const age = (dob) => {
  const d = new Date(dob);
  const now = new Date();
  let a = now.getUTCFullYear() - d.getUTCFullYear();
  if (now.getUTCMonth() < d.getUTCMonth() || (now.getUTCMonth() === d.getUTCMonth() && now.getUTCDate() < d.getUTCDate())) a--;
  return a;
};

const Visit = ({ appt, onChange }) => {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState(appt.clinicalNotes || "");
  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState(null);

  useEffect(() => {
    if (!open || history) return;
    api
      .get(`/doctor/appointments/${appt.id}/history`)
      .then(({ data }) => setHistory(data.history))
      .catch(() => setHistory([]));
  }, [open, history, appt.id]);

  const save = async (patch) => {
    setSaving(true);
    try {
      const { data } = await api.patch(`/doctor/appointments/${appt.id}`, patch);
      onChange(data.appointment);
      toast.success(patch.seen ? "Marked as seen" : "Notes saved");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <li className={`visit ${appt.seenAt ? "is-seen" : ""} ${open ? "is-open" : ""}`}>
      <button className="visit-row" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className="visit-time">{formatTime(appt.startsAt)}</span>
        <span className="visit-who">
          <span className="strong">{fullName(appt)}</span>
          <span className="sub">
            {age(appt.dob)} yrs · {appt.gender.toLowerCase()} · {appt.hasVisited ? "returning" : "new patient"}
          </span>
        </span>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={appt.seenAt ? "seen" : "status"}
            initial={{ opacity: 0, transform: "scale(0.9)" }}
            animate={{ opacity: 1, transform: "scale(1)" }}
            exit={{ opacity: 0, transform: "scale(0.9)" }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
          >
            {appt.seenAt ? (
              <span className="seen-tag"><Check size={14} aria-hidden="true" /> Seen</span>
            ) : (
              <StatusBadge status={appt.status} />
            )}
          </motion.span>
        </AnimatePresence>
      </button>

      <Collapse open={open}>
        <div className="visit-body">
          <dl className="visit-facts">
            <div><dt>Phone</dt><dd><a href={`tel:${appt.phone}`} className="plain-link">{appt.phone}</a></dd></div>
            <div><dt>Email</dt><dd><a href={`mailto:${appt.email}`} className="plain-link">{appt.email}</a></dd></div>
            <div><dt>Date of birth</dt><dd>{formatDate(appt.dob)}</dd></div>
            <div><dt>Address</dt><dd>{appt.address}</dd></div>
          </dl>
          {appt.notes && (
            <div className="patient-note">
              <span className="sub">Patient&apos;s note</span>
              <p>{appt.notes}</p>
            </div>
          )}

          <label className="field">
            <span className="field-label">Visit notes</span>
            <textarea
              rows={4}
              className="input"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Findings, plan, follow-up…"
            />
            <span className="field-hint">Visible to clinical staff only.</span>
          </label>

          <div className="visit-actions">
            <button
              className="btn btn-ghost btn-sm"
              disabled={saving || notes === (appt.clinicalNotes || "")}
              onClick={() => save({ clinicalNotes: notes })}
            >
              Save notes
            </button>
            {appt.seenAt ? (
              <button className="btn btn-ghost btn-sm" disabled={saving} onClick={() => save({ seen: false })}>
                Undo seen
              </button>
            ) : (
              <button className="btn btn-primary btn-sm" disabled={saving} onClick={() => save({ seen: true, clinicalNotes: notes })}>
                <Check size={14} aria-hidden="true" /> Mark as seen
              </button>
            )}
          </div>

          <div className="history">
            <span className="sub">Previous visits</span>
            {history === null ? (
              <span className="skeleton" style={{ width: "40%", marginTop: 8 }} />
            ) : history.length === 0 ? (
              <p className="muted">No earlier visits at ZeeCare.</p>
            ) : (
              <ul>
                {history.map((h) => (
                  <li key={h.id}>
                    <span className="strong">{formatDate(h.startsAt)}</span> · {h.department}, Dr. {h.doctor.lastName}
                    {h.clinicalNotes && <p>{h.clinicalNotes}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Collapse>
    </li>
  );
};

const MySchedule = () => {
  const { doctor } = useAdmin();
  const [date, setDate] = useState(hospitalDate());
  const { data, error, loading, reload, setData } = useFetch(`/doctor/appointments?date=${date}`, (d) => d.appointments);

  const isToday = date === hospitalDate();
  const label = formatDay(`${date}T12:00:00Z`, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const seen = data?.filter((a) => a.seenAt).length || 0;

  return (
    <>
      <PageHeader
        title={isToday ? `Today, Dr. ${doctor?.lastName || ""}` : label}
        description={isToday ? label : data ? `${data.length} appointments` : ""}
        actions={
          <div className="date-nav">
            <button className="icon-btn" onClick={() => setDate((d) => shiftDate(d, -1))} aria-label="Previous day">
              <ChevronLeft size={18} />
            </button>
            <input type="date" className="input input-sm" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Date" />
            <button className="icon-btn" onClick={() => setDate((d) => shiftDate(d, 1))} aria-label="Next day">
              <ChevronRight size={18} />
            </button>
            {!isToday && (
              <button className="btn btn-ghost btn-sm" onClick={() => setDate(hospitalDate())}>Today</button>
            )}
          </div>
        }
      />

      {data && data.length > 0 && (
        <div className="progress" aria-label={`${seen} of ${data.length} seen`}>
          <div className="progress-bar" style={{ transform: `scaleX(${seen / data.length})` }} />
          <span>{seen} of {data.length} seen</span>
        </div>
      )}

      {loading && !data ? (
        <TableSkeleton />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <Empty icon={CalendarClock} title="No appointments">Nothing booked for this day.</Empty>
      ) : (
        <ul className="card visits">
          {data.map((a) => (
            <Visit
              key={a.id}
              appt={a}
              onChange={(updated) => setData((list) => list.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)))}
            />
          ))}
        </ul>
      )}
    </>
  );
};

export default MySchedule;
