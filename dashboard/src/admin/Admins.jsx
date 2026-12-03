import { useState } from "react";
import { toast } from "sonner";
import { api, errorMessage } from "../lib/api";
import { useAdmin } from "../lib/auth";
import { useFetch } from "../lib/useFetch";
import { formatDate, fullName, initials } from "../lib/format";
import { ErrorBox, PageHeader, TableSkeleton } from "../components/ui";

const Admins = () => {
  const { admin: me } = useAdmin();
  const { data, error, loading, reload, setData } = useFetch("/admins", (d) => d.admins);
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);

  const grant = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data: res } = await api.post("/admins", { email });
      toast.success(res.message);
      setEmail("");
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const revoke = async (a) => {
    if (!window.confirm(`Remove admin access for ${a.email}?`)) return;
    try {
      await api.delete(`/admins/${a.id}`);
      setData((list) => list.filter((x) => x.id !== a.id));
      toast.success("Access removed");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <>
      <PageHeader title="Admins" description="People who can sign in to this dashboard." />

      <form className="card invite" onSubmit={grant}>
        <div>
          <label htmlFor="invite-email" className="strong">Give someone access</label>
          <p className="hint">
            If they already have an account they get access straight away. Otherwise we&apos;ll email them an invitation.
          </p>
        </div>
        <div className="invite-row">
          <input
            id="invite-email"
            type="email"
            className="input"
            placeholder="name@zeecare.example"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <button className="btn btn-primary" disabled={saving}>{saving ? "Sending…" : "Grant access"}</button>
        </div>
      </form>

      {loading && !data ? (
        <TableSkeleton rows={3} />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : (
        <div className="card table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Since</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {data.map((a) => (
                <tr key={a.id}>
                  <td>
                    <div className="person">
                      <span className="avatar" aria-hidden="true">{initials(a)}</span>
                      <span className="strong">{fullName(a)}</span>
                      {a.id === me?.id && <span className="tag">You</span>}
                    </div>
                  </td>
                  <td>{a.email}</td>
                  <td className="nowrap">{formatDate(a.createdAt)}</td>
                  <td className="actions">
                    {a.id !== me?.id && (
                      <button className="btn btn-ghost btn-sm danger" onClick={() => revoke(a)}>Remove</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

export default Admins;
