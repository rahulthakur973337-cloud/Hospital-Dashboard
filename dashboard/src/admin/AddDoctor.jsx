import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, ImagePlus } from "lucide-react";
import Field from "../components/Field";
import { PageHeader } from "../components/ui";
import { api, errorMessage } from "../lib/api";
import { DEPARTMENTS } from "../lib/format";

const AddDoctor = () => {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState("");
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    department: "",
    gender: "",
    bio: "",
  });

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const pickPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Photo must be under 5 MB");
      return;
    }
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = new FormData();
      Object.entries(form).forEach(([k, v]) => v && body.append(k, v));
      if (photo) body.append("avatar", photo);
      await api.post("/doctors", body);
      toast.success(`Dr. ${form.lastName} added`);
      navigate("/admin/doctors");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Link to="/admin/doctors" className="back-link">
        <ArrowLeft size={14} aria-hidden="true" /> Doctors
      </Link>
      <PageHeader title="Add a doctor" description="They'll appear on the public site and in the booking form." />

      <form className="card form-card" onSubmit={submit}>
        <div className="photo-row">
          {preview ? (
            <img src={preview} alt="" className="photo-preview" />
          ) : (
            <span className="photo-preview placeholder" aria-hidden="true">
              <ImagePlus size={20} strokeWidth={1.5} />
            </span>
          )}
          <div>
            <label className="btn btn-ghost btn-sm">
              {photo ? "Change photo" : "Upload photo"}
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={pickPhoto} hidden />
            </label>
            <p className="hint">Optional. Square JPG, PNG or WEBP, up to 5 MB.</p>
          </div>
        </div>

        <div className="form-grid">
          <Field label="First name" value={form.firstName} onChange={set("firstName")} required />
          <Field label="Last name" value={form.lastName} onChange={set("lastName")} required />
          <Field label="Work email" type="email" value={form.email} onChange={set("email")} required />
          <Field label="Phone" type="tel" value={form.phone} onChange={set("phone")} required />
          <Field label="Department" as="select" value={form.department} onChange={set("department")} required>
            <option value="" disabled>Select a department</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </Field>
          <Field label="Gender (optional)" as="select" value={form.gender} onChange={set("gender")}>
            <option value="">Not specified</option>
            <option value="FEMALE">Female</option>
            <option value="MALE">Male</option>
            <option value="OTHER">Other</option>
          </Field>
          <Field
            className="span-2"
            label="Short bio (optional)"
            as="textarea"
            rows={3}
            value={form.bio}
            onChange={set("bio")}
          />
        </div>

        <div className="form-footer">
          <Link to="/admin/doctors" className="btn btn-ghost">Cancel</Link>
          <button className="btn btn-primary" disabled={saving}>
            {saving ? "Saving…" : "Add doctor"}
          </button>
        </div>
      </form>
    </>
  );
};

export default AddDoctor;
