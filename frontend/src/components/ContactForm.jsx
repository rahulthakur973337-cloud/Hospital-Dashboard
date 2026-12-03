import { useState } from "react";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import Field from "./Field";
import SuccessCheck from "./SuccessCheck";
import { api, errorMessage } from "../lib/api";
import { AnimatePresence, EASE_OUT, motion } from "../lib/motion";

const empty = { firstName: "", lastName: "", email: "", phone: "", message: "" };
const swap = {
  initial: { opacity: 0, transform: "translateY(8px)" },
  animate: { opacity: 1, transform: "translateY(0px)" },
  exit: { opacity: 0, transform: "translateY(-8px)" },
  transition: { duration: 0.25, ease: EASE_OUT },
};

const ContactForm = () => {
  const [form, setForm] = useState(empty);
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState("");

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await api.post("/messages", form);
      setSentTo(form.email);
      setForm(empty);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <AnimatePresence mode="wait" initial={false}>
      {sentTo ? (
        <motion.div key="sent" className="sent" {...swap}>
          <SuccessCheck />
          <h3 className="h3">Message sent</h3>
          <p className="muted">We&apos;ll reply to {sentTo} within one working day.</p>
          <button className="btn btn-ghost btn-sm" onClick={() => setSentTo("")}>Send another</button>
        </motion.div>
      ) : (
        <motion.form key="form" className="form" onSubmit={submit} {...swap}>
          <div className="form-row">
            <Field label="First name" value={form.firstName} onChange={set("firstName")} required autoComplete="given-name" />
            <Field label="Last name" value={form.lastName} onChange={set("lastName")} required autoComplete="family-name" />
          </div>
          <div className="form-row">
            <Field label="Email" type="email" value={form.email} onChange={set("email")} required autoComplete="email" />
            <Field label="Phone" type="tel" value={form.phone} onChange={set("phone")} required autoComplete="tel" />
          </div>
          <Field
            label="How can we help?"
            as="textarea"
            rows={5}
            value={form.message}
            onChange={set("message")}
            required
            minLength={10}
            hint="Please don't include medical history here. For urgent symptoms, call us."
          />
          <div>
            <button className="btn btn-primary" disabled={sending}>
              {sending ? <span className="btn-spinner" aria-hidden="true" /> : null}
              {sending ? "Sending…" : "Send message"}
              {!sending && <ArrowRight size={16} className="arrow" />}
            </button>
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  );
};

export default ContactForm;
