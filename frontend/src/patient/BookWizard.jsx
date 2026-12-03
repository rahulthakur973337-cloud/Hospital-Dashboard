import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Check, Clock, Stethoscope, UserRound } from "lucide-react";
import Field from "../components/Field";
import SlotPicker from "../components/SlotPicker";
import { api, errorMessage } from "../lib/api";
import { useSession } from "../lib/auth";
import { DEPARTMENTS } from "../lib/data";
import { formatDateTime, hospitalDate } from "../lib/time";
import { usePatient } from "./PatientLayout";
import SuccessCheck from "../components/SuccessCheck";
import { AnimatePresence, EASE_OUT, SPRING, motion, useReducedMotion } from "../lib/motion";

// Steps slide in the direction of travel: forward enters from the right, back from the left.
const stepVariants = {
  enter: ({ dir, reduce }) => ({ opacity: 0, transform: reduce ? "none" : `translateX(${dir * 32}px)` }),
  center: { opacity: 1, transform: "translateX(0px)", transition: { duration: 0.25, ease: EASE_OUT } },
  exit: ({ dir, reduce }) => ({ opacity: 0, transform: reduce ? "none" : `translateX(${dir * -32}px)`, transition: { duration: 0.15, ease: EASE_OUT } }),
};

const chipMotion = {
  layout: true,
  initial: { opacity: 0, transform: "scale(0.95)" },
  animate: { opacity: 1, transform: "scale(1)" },
  exit: { opacity: 0, transform: "scale(0.95)" },
  transition: { ...SPRING, opacity: { duration: 0.2, ease: EASE_OUT } },
};

const STEPS = ["Department", "Doctor", "Time", "Details", "Confirm"];
const initials = (d) => `${d.firstName?.[0] || ""}${d.lastName?.[0] || ""}`;

const BookWizard = () => {
  const [params] = useSearchParams();
  const { user } = useSession();
  const { me } = usePatient();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const reduce = useReducedMotion();
  const [doctors, setDoctors] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);
  const [form, setForm] = useState({
    department: "",
    doctorId: "",
    startsAt: "",
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    email: user?.email || "",
    phone: "",
    dob: "",
    gender: "",
    address: "",
    notes: "",
    hasVisited: false,
    saveProfile: true,
  });

  useEffect(() => {
    api
      .get("/doctors")
      .then(({ data }) => {
        setDoctors(data.doctors);
        // Deep link from the doctor directory: /patient/book?doctor=<id>
        const pre = data.doctors.find((d) => d.id === params.get("doctor") && d.bookable);
        if (pre) {
          setForm((f) => ({ ...f, department: pre.department, doctorId: pre.id }));
          setStep(2);
        }
      })
      .catch(() => setDoctors([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Prefill saved details once the profile has loaded.
  useEffect(() => {
    if (!me) return;
    setForm((f) => ({
      ...f,
      phone: f.phone || me.phone || "",
      dob: f.dob || (me.dob ? me.dob.slice(0, 10) : ""),
      gender: f.gender || me.gender || "",
      address: f.address || me.address || "",
    }));
  }, [me]);

  const bookable = useMemo(() => (doctors || []).filter((d) => d.bookable), [doctors]);
  const inDept = bookable.filter((d) => d.department === form.department);
  const doctor = bookable.find((d) => d.id === form.doctorId);
  const deptCount = (name) => bookable.filter((d) => d.department === name).length;

  const set = (key) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
  };

  const detailsValid = ["firstName", "lastName", "email", "phone", "dob", "gender", "address"].every((k) => String(form[k]).trim());
  const canNext = [Boolean(form.department), Boolean(form.doctorId), Boolean(form.startsAt), detailsValid, true][step];

  const go = (n) => {
    const next = Math.max(0, Math.min(STEPS.length - 1, n));
    setDir(next >= step ? 1 : -1);
    setStep(next);
  };

  const chooseDept = (name) => {
    setForm((f) => ({ ...f, department: name, doctorId: "", startsAt: "" }));
    const only = bookable.filter((d) => d.department === name);
    if (only.length === 1) {
      setForm((f) => ({ ...f, doctorId: only[0].id }));
      go(2);
    } else go(1);
  };

  const chooseDoctor = (id) => {
    setForm((f) => ({ ...f, doctorId: id, startsAt: "" }));
    go(2);
  };

  const submit = async () => {
    setSubmitting(true);
    try {
      const { data } = await api.post("/appointments", form);
      setDone(data.appointment);
    } catch (err) {
      toast.error(errorMessage(err));
      if (err?.response?.status === 409) {
        setForm((f) => ({ ...f, startsAt: "" }));
        go(2);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="book-done animate-in">
        <SuccessCheck />
        <h1 className="h1 done-title">Request sent</h1>
        <p className="lede">
          {done.department} with Dr. {done.doctor.lastName} on {formatDateTime(done.startsAt)}. We&apos;ve emailed you a copy and
          will confirm within one working day.
        </p>
        <div className="hero-actions">
          <Link to="/patient/appointments" className="btn btn-primary">View my appointments</Link>
          <button
            className="btn btn-ghost"
            onClick={() => {
              setDone(null);
              setForm((f) => ({ ...f, department: "", doctorId: "", startsAt: "", notes: "" }));
              go(0);
            }}
          >
            Book another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="wizard">
      <div className="page-head">
        <h1 className="h1">Book an appointment</h1>
        <p className="muted">Step {step + 1} of {STEPS.length}: {STEPS[step]}</p>
      </div>

      <ol className="stepper" aria-label="Booking steps" style={{ "--progress": step / (STEPS.length - 1) }}>
        {STEPS.map((label, i) => (
          <li key={label} className={i < step ? "is-done" : i === step ? "is-current" : ""}>
            <button onClick={() => i < step && go(i)} disabled={i >= step} aria-current={i === step ? "step" : undefined}>
              <span className="step-dot">{i < step ? <Check size={13} strokeWidth={3} /> : i + 1}</span>
              <span className="step-label">{label}</span>
            </button>
          </li>
        ))}
      </ol>

      {/* Running summary of choices */}
      <div className="summary-chips">
        <AnimatePresence mode="popLayout" initial={false}>
          {form.department && step > 0 && (
            <motion.span key="dept" className="chip static" {...chipMotion}><Stethoscope size={14} /> {form.department}</motion.span>
          )}
          {doctor && step > 1 && (
            <motion.span key="doc" className="chip static" {...chipMotion}><UserRound size={14} /> Dr. {doctor.lastName}</motion.span>
          )}
          {form.startsAt && step > 2 && (
            <motion.span key={form.startsAt} className="chip static" {...chipMotion}><Clock size={14} /> {formatDateTime(form.startsAt)}</motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="wizard-stage">
      <AnimatePresence mode="wait" initial={false} custom={{ dir, reduce }}>
      <motion.section
        className="wizard-panel"
        key={step}
        custom={{ dir, reduce }}
        variants={stepVariants}
        initial="enter"
        animate="center"
        exit="exit"
      >
        {step === 0 && (
          doctors === null ? (
            <div className="skeleton" style={{ height: 240 }} />
          ) : (
            <div className="choice-grid">
              {DEPARTMENTS.map(({ name, icon: Icon, blurb }) => {
                const n = deptCount(name);
                return (
                  <button
                    key={name}
                    className={`choice ${form.department === name ? "is-selected" : ""}`}
                    onClick={() => chooseDept(name)}
                    disabled={n === 0}
                  >
                    {form.department === name && <span className="choice-tick"><Check size={14} strokeWidth={3} /></span>}
                    <span className="choice-icon"><Icon size={22} strokeWidth={1.75} /></span>
                    <strong>{name}</strong>
                    <span className="sub">{n ? `${n} doctor${n > 1 ? "s" : ""}` : "Not bookable online"}</span>
                    <span className="choice-blurb">{blurb}</span>
                  </button>
                );
              })}
            </div>
          )
        )}

        {step === 1 && (
          <div className="choice-grid">
            {inDept.map((d) => (
              <button key={d.id} className={`choice choice-doctor ${form.doctorId === d.id ? "is-selected" : ""}`} onClick={() => chooseDoctor(d.id)}>
                {form.doctorId === d.id && <span className="choice-tick"><Check size={14} strokeWidth={3} /></span>}
                {d.avatarUrl ? <img src={d.avatarUrl} alt="" className="avatar avatar-lg" /> : <span className="avatar avatar-lg">{initials(d)}</span>}
                <strong>Dr. {d.firstName} {d.lastName}</strong>
                <span className="sub">{d.slotMinutes}-minute appointments</span>
                {d.bio && <span className="choice-blurb">{d.bio}</span>}
              </button>
            ))}
          </div>
        )}

        {step === 2 && doctor && (
          <div className="panel">
            <SlotPicker doctorId={doctor.id} value={form.startsAt} onChange={(startsAt) => setForm((f) => ({ ...f, startsAt }))} />
          </div>
        )}

        {step === 3 && (
          <div className="panel form">
            <div className="form-row">
              <Field label="First name" value={form.firstName} onChange={set("firstName")} required autoComplete="given-name" />
              <Field label="Last name" value={form.lastName} onChange={set("lastName")} required autoComplete="family-name" />
            </div>
            <div className="form-row">
              <Field label="Email" type="email" value={form.email} onChange={set("email")} required autoComplete="email" />
              <Field label="Phone" type="tel" value={form.phone} onChange={set("phone")} required autoComplete="tel" />
            </div>
            <div className="form-row">
              <Field label="Date of birth" type="date" value={form.dob} onChange={set("dob")} required max={hospitalDate()} />
              <Field label="Sex" as="select" value={form.gender} onChange={set("gender")} required>
                <option value="" disabled>Select</option>
                <option value="FEMALE">Female</option>
                <option value="MALE">Male</option>
                <option value="OTHER">Other / prefer not to say</option>
              </Field>
            </div>
            <Field label="Home address" value={form.address} onChange={set("address")} required autoComplete="street-address" />
            <Field label="Reason for visit (optional)" as="textarea" rows={3} value={form.notes} onChange={set("notes")} />
            <label className="toggle">
              <input type="checkbox" checked={form.hasVisited} onChange={set("hasVisited")} />
              <span className="toggle-track" />
              I&apos;ve been a patient here before
            </label>
            <label className="toggle">
              <input type="checkbox" checked={form.saveProfile} onChange={set("saveProfile")} />
              <span className="toggle-track" />
              Save my details for next time
            </label>
          </div>
        )}

        {step === 4 && doctor && (
          <div className="review float">
            <dl>
              <div><dt>Department</dt><dd>{form.department}</dd></div>
              <div><dt>Doctor</dt><dd>Dr. {doctor.firstName} {doctor.lastName}</dd></div>
              <div><dt>When</dt><dd>{formatDateTime(form.startsAt)}</dd></div>
              <div><dt>Patient</dt><dd>{form.firstName} {form.lastName}</dd></div>
              <div><dt>Contact</dt><dd>{form.email} · {form.phone}</dd></div>
              {form.notes && <div><dt>Reason</dt><dd>{form.notes}</dd></div>}
            </dl>
            <p className="muted small">
              This is a request. We&apos;ll confirm by email within one working day, and remind you the day before.
            </p>
          </div>
        )}
      </motion.section>
      </AnimatePresence>
      </div>

      <div className="wizard-foot">
        <button className="btn btn-ghost" onClick={() => go(step - 1)} disabled={step === 0}>
          <ArrowLeft size={16} /> Back
        </button>
        {step < STEPS.length - 1 ? (
          <button className="btn btn-dark" onClick={() => go(step + 1)} disabled={!canNext}>
            Continue <ArrowRight size={16} className="arrow" />
          </button>
        ) : (
          <button className="btn btn-primary" onClick={submit} disabled={submitting}>
            {submitting ? "Sending…" : "Request appointment"}
          </button>
        )}
      </div>
    </div>
  );
};

export default BookWizard;
