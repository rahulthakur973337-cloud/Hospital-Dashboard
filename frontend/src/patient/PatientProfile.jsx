import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Check } from "lucide-react";
import Field from "../components/Field";
import { api, errorMessage } from "../lib/api";
import { useSession } from "../lib/auth";
import { hospitalDate } from "../lib/time";
import { usePatient } from "./PatientLayout";

const empty = { phone: "", dob: "", gender: "", address: "" };

const PatientProfile = () => {
  const { user } = useSession();
  const { me, reloadMe } = usePatient();
  const [form, setForm] = useState(null);
  const [initial, setInitial] = useState(empty);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (me === null) return;
    const v = me
      ? { phone: me.phone || "", dob: me.dob ? me.dob.slice(0, 10) : "", gender: me.gender || "", address: me.address || "" }
      : empty;
    setForm(v);
    setInitial(v);
  }, [me]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const dirty = form && Object.keys(empty).some((k) => form[k] !== initial[k]);
  const filled = form ? Object.values(form).filter(Boolean).length : 0;

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.patch("/me/profile", form);
      toast.success(data.message);
      setInitial(form);
      reloadMe();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="stagger">
      <div className="page-head">
        <h1 className="h1">Profile</h1>
        <p className="muted">Saved details fill in your booking form automatically.</p>
      </div>

      <div className="profile-grid">
        <aside className="float profile-card">
          {user?.imageUrl ? <img src={user.imageUrl} alt="" className="avatar avatar-lg" /> : <span className="avatar avatar-lg">{user?.firstName?.[0]}</span>}
          <strong className="profile-name">{user?.firstName} {user?.lastName}</strong>
          <span className="sub">{user?.email}</span>
          <div className="meter big" aria-label={`${filled} of 4 details saved`}>
            <span style={{ width: `${(filled / 4) * 100}%` }} />
          </div>
          <span className="sub">{filled === 4 ? <><Check size={13} /> All details saved</> : `${filled} of 4 details saved`}</span>
          <p className="faint small">Name, email and password are managed from the account menu.</p>
        </aside>

        <form className="panel form" onSubmit={save}>
          {!form ? (
            <div className="skeleton" style={{ height: 220 }} />
          ) : (
            <>
              <div className="form-row">
                <Field label="Phone" type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" />
                <Field label="Date of birth" type="date" value={form.dob} onChange={set("dob")} max={hospitalDate()} />
              </div>
              <Field label="Sex" as="select" value={form.gender} onChange={set("gender")}>
                <option value="">Not specified</option>
                <option value="FEMALE">Female</option>
                <option value="MALE">Male</option>
                <option value="OTHER">Other / prefer not to say</option>
              </Field>
              <Field label="Home address" value={form.address} onChange={set("address")} autoComplete="street-address" />
              <div className="form-actions">
                <button className="btn btn-dark" disabled={!dirty || saving}>{saving ? "Saving…" : "Save changes"}</button>
                {dirty && (
                  <button type="button" className="btn btn-ghost" onClick={() => setForm(initial)}>Discard</button>
                )}
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
};

export default PatientProfile;
