import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { api, errorMessage } from "../lib/api";
import { useAdmin } from "../lib/auth";
import { ErrorBox, PageHeader, TableSkeleton } from "./ui";
import { TZ_LABEL } from "../lib/time";
import { AnimatePresence, EASE_OUT, motion } from "../lib/motion";

// Stable keys so add/remove animations target the right block (array index shifts on delete).
let uidCounter = 0;
const nextUid = () => `blk-${++uidCounter}`;
const withIds = (hours) => hours.map((h) => ({ ...h, uid: nextUid() }));

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const SLOT_OPTIONS = [10, 15, 20, 30, 45, 60];

const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** Weekly availability. Admins edit any doctor at /doctors/:id/hours; doctors edit their own at /hours. */
const HoursEditor = () => {
  const params = useParams();
  const { doctor: me } = useAdmin();
  const doctorId = params.id || me?.id;
  const isSelf = !params.id;

  const [state, setState] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!doctorId) return;
    api
      .get(`/doctors/${doctorId}/hours`)
      .then(({ data }) => setState({ name: data.name, slotMinutes: data.slotMinutes, hours: withIds(data.hours) }))
      .catch((err) => setError(errorMessage(err)));
  }, [doctorId]);

  const update = (fn) => {
    setState((s) => ({ ...s, ...fn(s) }));
    setDirty(true);
  };

  const addBlock = (weekday) =>
    update((s) => {
      const sameDay = s.hours.filter((h) => h.weekday === weekday);
      const last = sameDay[sameDay.length - 1];
      const block = last ? { weekday, start: last.end, end: last.end < "17:00" ? "17:00" : "20:00" } : { weekday, start: "09:00", end: "17:00" };
      return { hours: [...s.hours, { ...block, uid: nextUid() }] };
    });

  const removeBlock = (index) => update((s) => ({ hours: s.hours.filter((_, i) => i !== index) }));
  const setBlock = (index, key, value) =>
    update((s) => ({ hours: s.hours.map((h, i) => (i === index ? { ...h, [key]: value } : h)) }));

  const invalid = state?.hours.some((h) => toMinutes(h.end) - toMinutes(h.start) < state.slotMinutes);

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await api.put(`/doctors/${doctorId}/hours`, { slotMinutes: state.slotMinutes, hours: state.hours });
      setState({ name: data.name, slotMinutes: data.slotMinutes, hours: withIds(data.hours) });
      setDirty(false);
      toast.success(data.message);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const perWeek = state
    ? state.hours.reduce((n, h) => n + Math.max(0, Math.floor((toMinutes(h.end) - toMinutes(h.start)) / state.slotMinutes)), 0)
    : 0;

  return (
    <>
      {!isSelf && (
        <Link to="/admin/doctors" className="back-link">
          <ArrowLeft size={14} aria-hidden="true" /> Doctors
        </Link>
      )}
      <PageHeader
        title={isSelf ? "Working hours" : state ? `${state.name} · hours` : "Working hours"}
        description={`Weekly times patients can book online, in ${TZ_LABEL}. Changes don't affect existing bookings.`}
        actions={
          state && (
            <button className="btn btn-primary" onClick={save} disabled={!dirty || saving || invalid}>
              {saving ? "Saving…" : "Save changes"}
            </button>
          )
        }
      />

      {error ? (
        <ErrorBox message={error} />
      ) : !state ? (
        <TableSkeleton rows={7} />
      ) : (
        <>
          <div className="card hours-settings">
            <label className="inline-field">
              <span>Appointment length</span>
              <select
                className="input input-sm"
                value={state.slotMinutes}
                onChange={(e) => update(() => ({ slotMinutes: Number(e.target.value) }))}
              >
                {SLOT_OPTIONS.map((m) => (
                  <option key={m} value={m}>{m} minutes</option>
                ))}
              </select>
            </label>
            <span className="muted">{perWeek} bookable slots per week</span>
          </div>

          <div className="card">
            {WEEKDAYS.map((label, i) => {
              const weekday = i + 1;
              const blocks = state.hours.map((h, index) => ({ ...h, index })).filter((h) => h.weekday === weekday);
              return (
                <div key={weekday} className="hours-row">
                  <span className="hours-day">{label}</span>
                  <div className="hours-blocks">
                    {blocks.length === 0 && <span className="muted">Not available</span>}
                    <AnimatePresence initial={false}>
                    {blocks.map((b) => {
                      const bad = toMinutes(b.end) - toMinutes(b.start) < state.slotMinutes;
                      return (
                        <motion.div
                          key={b.uid}
                          layout
                          className={`hours-block ${bad ? "is-invalid" : ""}`}
                          initial={{ opacity: 0, transform: "translateY(-4px)" }}
                          animate={{ opacity: 1, transform: "translateY(0px)" }}
                          exit={{ opacity: 0, transform: "scale(0.97)" }}
                          transition={{ duration: 0.2, ease: EASE_OUT }}
                        >
                          <input
                            type="time"
                            step={300}
                            className="input input-sm"
                            value={b.start}
                            onChange={(e) => setBlock(b.index, "start", e.target.value)}
                            aria-label={`${label} start`}
                          />
                          <span className="muted">to</span>
                          <input
                            type="time"
                            step={300}
                            className="input input-sm"
                            value={b.end}
                            onChange={(e) => setBlock(b.index, "end", e.target.value)}
                            aria-label={`${label} end`}
                          />
                          <button className="icon-btn danger" onClick={() => removeBlock(b.index)} aria-label="Remove">
                            <Trash2 size={15} />
                          </button>
                        </motion.div>
                      );
                    })}
                    </AnimatePresence>
                  </div>
                  <button className="btn btn-ghost btn-sm" onClick={() => addBlock(weekday)}>
                    <Plus size={14} aria-hidden="true" /> Add
                  </button>
                </div>
              );
            })}
          </div>
          {invalid && <p className="error-inline">Each block must be at least {state.slotMinutes} minutes long.</p>}
        </>
      )}
    </>
  );
};

export default HoursEditor;
