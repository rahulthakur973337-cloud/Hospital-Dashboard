import { useRef, useState } from "react";
import { toast } from "sonner";
import { X } from "lucide-react";
import SlotPicker from "../components/SlotPicker";
import { api, errorMessage } from "../lib/api";
import { formatDateTime } from "../lib/time";
import { Modal } from "../lib/motion";

/** Always mounted by callers via <RescheduleDialog appointment={x|null}>, so the exit animation can play. */
export const RescheduleDialog = ({ appointment, onClose, onDone }) => {
  // Keep the last appointment so the dialog still has content while it animates out.
  const last = useRef(appointment);
  if (appointment) last.current = appointment;
  return (
    <Modal open={Boolean(appointment)} onClose={onClose} labelledBy="reschedule-title">
      {last.current && <RescheduleBody key={last.current.id} appointment={last.current} onClose={onClose} onDone={onDone} />}
    </Modal>
  );
};

const RescheduleBody = ({ appointment, onClose, onDone }) => {
  const [startsAt, setStartsAt] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await api.post(`/appointments/${appointment.id}/reschedule`, { startsAt });
      toast.success(data.message);
      onDone(data.appointment);
    } catch (err) {
      toast.error(errorMessage(err));
      if (err?.response?.status === 409) setStartsAt("");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="dialog-head">
          <h2 id="reschedule-title" className="h3">Move appointment</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
      </div>
      <p className="muted small">
          Currently {formatDateTime(appointment.startsAt)} with Dr. {appointment.doctor.lastName}.
      </p>
      <SlotPicker doctorId={appointment.doctor.id} value={startsAt} onChange={setStartsAt} ignoreAppointmentId={appointment.id} />
      <div className="dialog-actions">
          <button className="btn btn-ghost" onClick={onClose}>Keep current time</button>
          <button className="btn btn-primary" disabled={!startsAt || saving} onClick={save}>
            {saving ? "Moving…" : startsAt ? `Move to ${formatDateTime(startsAt)}` : "Pick a new time"}
          </button>
      </div>
    </>
  );
};

export const cancelAppointment = async (a, onDone) => {
  if (!window.confirm(`Cancel your ${a.department} appointment on ${formatDateTime(a.startsAt)}?`)) return;
  try {
    const { data } = await api.post(`/appointments/${a.id}/cancel`);
    onDone(data.appointment);
    toast.success("Appointment cancelled");
  } catch (err) {
    toast.error(errorMessage(err));
  }
};
