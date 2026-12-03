import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { CalendarDays, Columns3, GripVertical, Rows3, Search, Trash2 } from "lucide-react";
import { api, errorMessage } from "../lib/api";
import { useFetch } from "../lib/useFetch";
import { STATUS_LABEL, formatDate, fullName } from "../lib/format";
import { formatDateTime } from "../lib/time";
import { Segmented } from "../lib/ui";
import { Empty, ErrorBox, PageHeader, TableSkeleton } from "../components/ui";
import { AnimatePresence, EASE_OUT, SPRING, motion } from "../lib/motion";

const STATUSES = ["PENDING", "ACCEPTED", "REJECTED", "CANCELLED"];
const VIEW_KEY = "zeecare-appt-view";

const readView = () => {
  try {
    return localStorage.getItem(VIEW_KEY) || "table";
  } catch {
    return "table";
  }
};

const StatusSelect = ({ a, onChange }) => (
  <select
    className={`status-select status-${a.status.toLowerCase()}`}
    value={a.status}
    onChange={(e) => onChange(e.target.value)}
    aria-label={`Status for ${fullName(a)}`}
  >
    {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
  </select>
);

const Board = ({ rows, onMove }) => {
  const [dragId, setDragId] = useState(null);
  const [over, setOver] = useState(null);

  return (
    <div className="board">
      {STATUSES.map((status) => {
        const items = rows.filter((a) => a.status === status);
        return (
          <section
            key={status}
            className={`board-col ${over === status ? "is-over" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(status);
            }}
            onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(null)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(null);
              const id = e.dataTransfer.getData("text/plain");
              const a = rows.find((x) => x.id === id);
              if (a && a.status !== status) onMove(a, status);
            }}
          >
            <header className="board-head">
              <span className={`badge badge-${status.toLowerCase()}`}>{STATUS_LABEL[status]}</span>
              <span className="count">{items.length}</span>
            </header>
            <div className="board-list">
              {items.map((a) => (
                // layoutId lets a card fly from its old column to the new one (spatial consistency).
                // Native HTML5 drag stays on the inner <article>; Motion's own drag props would intercept it.
                <motion.div key={a.id} layoutId={`card-${a.id}`} transition={SPRING}>
                <article
                  className={`board-card ${dragId === a.id ? "is-dragging" : ""}`}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", a.id);
                    e.dataTransfer.effectAllowed = "move";
                    setDragId(a.id);
                  }}
                  onDragEnd={() => setDragId(null)}
                >
                  <div className="board-card-top">
                    <span className="strong">{fullName(a)}</span>
                    <GripVertical size={15} className="grip" aria-hidden="true" />
                  </div>
                  <span className="sub">{formatDateTime(a.startsAt)}</span>
                  <span className="sub">{a.department} · Dr. {a.doctor.lastName}</span>
                  {/* Keyboard / touch alternative to dragging */}
                  <StatusSelect a={a} onChange={(s) => onMove(a, s)} />
                </article>
                </motion.div>
              ))}
              {items.length === 0 && (
                <motion.p className="board-empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2, ease: EASE_OUT }}>
                  Drop here
                </motion.p>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
};

const Appointments = () => {
  const [params, setParams] = useSearchParams();
  const filter = params.get("status") || "";
  const [query, setQuery] = useState(params.get("q") || "");
  const [view, setView] = useState(readView);
  const [flashId, setFlashId] = useState(null);
  const { data, error, loading, reload, setData } = useFetch("/appointments", (d) => d.appointments);

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_KEY, view);
    } catch {
      /* ignore */
    }
  }, [view]);

  const counts = useMemo(() => {
    const c = { "": data?.length || 0 };
    data?.forEach((a) => (c[a.status] = (c[a.status] || 0) + 1));
    return c;
  }, [data]);

  const searched = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data || []).filter(
      (a) =>
        !q ||
        `${a.firstName} ${a.lastName} ${a.email} ${a.phone} ${a.doctor.firstName} ${a.doctor.lastName} ${a.department}`
          .toLowerCase()
          .includes(q)
    );
  }, [data, query]);

  const rows = view === "board" ? searched : searched.filter((a) => !filter || a.status === filter);

  const patch = async (a, body, label) => {
    const prev = data;
    setData((list) => list.map((x) => (x.id === a.id ? { ...x, ...body } : x)));
    try {
      await api.patch(`/appointments/${a.id}`, body);
      if (label) toast.success(label);
      // Brief row highlight confirms which record changed
      setFlashId(a.id);
      setTimeout(() => setFlashId((id) => (id === a.id ? null : id)), 900);
    } catch (err) {
      setData(prev);
      toast.error(errorMessage(err));
    }
  };

  const move = (a, status) =>
    patch(a, { status }, `${fullName(a)} → ${STATUS_LABEL[status]}${status === "ACCEPTED" || status === "REJECTED" ? " · patient emailed" : ""}`);

  const remove = async (a) => {
    if (!window.confirm(`Delete the appointment for ${fullName(a)} on ${formatDateTime(a.startsAt)}? This can't be undone.`)) return;
    try {
      await api.delete(`/appointments/${a.id}`);
      setData((list) => list.filter((x) => x.id !== a.id));
      toast.success("Appointment deleted");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <>
      <PageHeader
        title="Appointments"
        description="Confirm or decline requests. Patients are emailed automatically."
        actions={
          <Segmented
            label="View"
            value={view}
            onChange={setView}
            options={[
              { value: "table", label: "Table", icon: <Rows3 size={15} /> },
              { value: "board", label: "Board", icon: <Columns3 size={15} /> },
            ]}
          />
        }
      />

      <div className="toolbar">
        {view === "table" ? (
          <div className="chips" role="tablist">
            {[["", "All"], ...STATUSES.map((s) => [s, STATUS_LABEL[s]])].map(([value, label]) => (
              <button
                key={value}
                role="tab"
                aria-selected={filter === value}
                className="chip"
                onClick={() => setParams(value ? { status: value } : {})}
              >
                {label}
                <span className="chip-count">{counts[value] || 0}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="muted small">Drag a card to another column to change its status.</p>
        )}
        <label className="search">
          <Search size={16} />
          <input
            type="search"
            placeholder="Search patient, doctor, department"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search appointments"
          />
        </label>
      </div>

      {loading && !data ? (
        <TableSkeleton />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : view === "board" ? (
        <Board rows={rows} onMove={move} />
      ) : rows.length === 0 ? (
        <Empty icon={CalendarDays} title="No appointments">
          {query || filter ? "Nothing matches the current filters." : "New requests from the website will appear here."}
        </Empty>
      ) : (
        <div className="card table-scroll animate-in">
          <table className="table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>When</th>
                <th>Doctor</th>
                <th>Contact</th>
                <th>Returning</th>
                <th>Status</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
              {rows.map((a) => (
                <motion.tr
                  key={a.id}
                  className={flashId === a.id ? "is-flash" : ""}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                >
                  <td>
                    <div className="person">
                      <span className="avatar avatar-sm">{a.firstName[0]}{a.lastName[0]}</span>
                      <div>
                        <span className="strong">{fullName(a)}</span>
                        <span className="sub">DOB {formatDate(a.dob)}</span>
                      </div>
                    </div>
                  </td>
                  <td className="nowrap">{formatDateTime(a.startsAt)}</td>
                  <td>
                    Dr. {a.doctor.firstName} {a.doctor.lastName}
                    <span className="sub">{a.department}</span>
                  </td>
                  <td>
                    <a href={`mailto:${a.email}`} className="plain-link">{a.email}</a>
                    <span className="sub">{a.phone}</span>
                  </td>
                  <td>
                    <label className="toggle" title="Patient has visited before">
                      <input type="checkbox" checked={a.hasVisited} onChange={(e) => patch(a, { hasVisited: e.target.checked })} />
                      <span className="toggle-track" />
                    </label>
                  </td>
                  <td><StatusSelect a={a} onChange={(s) => move(a, s)} /></td>
                  <td className="actions">
                    <button className="icon-btn danger" onClick={() => remove(a)} aria-label="Delete appointment">
                      <Trash2 size={16} />
                    </button>
                  </td>
                </motion.tr>
              ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

export default Appointments;
