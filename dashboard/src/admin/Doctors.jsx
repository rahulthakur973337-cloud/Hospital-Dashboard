import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Clock, Plus, Stethoscope, Trash2 } from "lucide-react";
import { api, errorMessage } from "../lib/api";
import { useFetch } from "../lib/useFetch";
import { initials } from "../lib/format";
import { Empty, ErrorBox, PageHeader, TableSkeleton } from "../components/ui";

const Doctors = () => {
  const { data, error, loading, reload, setData } = useFetch("/admin/doctors", (d) => d.doctors);

  const remove = async (d) => {
    if (!window.confirm(`Remove Dr. ${d.firstName} ${d.lastName} from the directory?`)) return;
    try {
      await api.delete(`/doctors/${d.id}`);
      setData((list) => list.filter((x) => x.id !== d.id));
      toast.success("Doctor removed");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <>
      <PageHeader
        title="Doctors"
        description="Consultants shown on the public site. A doctor gets a clinician login by signing in with the email listed here."
        actions={
          <Link to="/admin/doctors/new" className="btn btn-primary">
            <Plus size={16} aria-hidden="true" /> Add doctor
          </Link>
        }
      />

      {loading && !data ? (
        <TableSkeleton />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <Empty icon={Stethoscope} title="No doctors yet">
          Add your first consultant so patients can start booking.
        </Empty>
      ) : (
        <div className="card table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Department</th>
                <th>Contact</th>
                <th>Booking</th>
                <th>Login</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.id}>
                  <td>
                    <div className="person">
                      {d.avatarUrl ? (
                        <img src={d.avatarUrl} alt="" className="avatar" />
                      ) : (
                        <span className="avatar" aria-hidden="true">{initials(d)}</span>
                      )}
                      <span className="strong">Dr. {d.firstName} {d.lastName}</span>
                    </div>
                  </td>
                  <td>{d.department}</td>
                  <td>
                    <a href={`mailto:${d.email}`} className="plain-link">{d.email}</a>
                    <span className="sub">{d.phone}</span>
                  </td>
                  <td>
                    {d.bookable ? (
                      <span className="sub">{d.slotMinutes}-min slots</span>
                    ) : (
                      <span className="badge badge-pending">No hours set</span>
                    )}
                  </td>
                  <td>
                    {d.hasLogin ? <span className="tag">Active</span> : <span className="sub">Not signed in yet</span>}
                  </td>
                  <td className="actions">
                    <Link to={`/admin/doctors/${d.id}/hours`} className="btn btn-ghost btn-sm">
                      <Clock size={14} aria-hidden="true" /> Hours
                    </Link>
                    <button className="icon-btn danger" onClick={() => remove(d)} aria-label={`Remove Dr. ${d.lastName}`}>
                      <Trash2 size={16} />
                    </button>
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

export default Doctors;
