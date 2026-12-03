import { Link } from "react-router-dom";
import { ArrowRight, CalendarCheck, CalendarDays, Clock, Mail, Stethoscope, Users } from "lucide-react";
import { useAdmin } from "../lib/auth";
import { useFetch } from "../lib/useFetch";
import { fullName, relativeTime } from "../lib/format";
import { formatDateTime } from "../lib/time";
import { CountUp } from "../lib/ui";
import { onSpotlightMove } from "../lib/motion";
import { Empty, ErrorBox, PageHeader, StatusBadge, TableSkeleton } from "../components/ui";
import { DailyBars, DepartmentBars, StatusDonut } from "../components/Charts";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

const Stat = ({ label, value, to, icon: Icon, tone }) => (
  <Link to={to} className="stat hover-lift spotlight" onPointerMove={onSpotlightMove}>
    <span className={`stat-icon ${tone}`}><Icon size={18} /></span>
    <span className="stat-value"><CountUp value={value} /></span>
    <span className="stat-label">{label}</span>
    <ArrowRight size={16} className="stat-go" />
  </Link>
);

const Overview = () => {
  const { admin } = useAdmin();
  const stats = useFetch("/stats", (d) => d);
  const appts = useFetch("/appointments?status=PENDING", (d) => d.appointments);
  const messages = useFetch("/messages", (d) => d.messages);

  const s = stats.data?.stats || {};
  const charts = stats.data?.charts;

  return (
    <div className="stagger">
      <PageHeader
        title={`${greeting()}, ${admin?.firstName || "there"}`}
        description={new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
        actions={
          <Link to="/admin/appointments?status=PENDING" className="btn btn-dark">
            Review requests {s.pending > 0 && <span className="btn-count">{s.pending}</span>}
          </Link>
        }
      />

      {stats.error && <ErrorBox message={stats.error} onRetry={stats.reload} />}

      <div className="stats">
        <Stat label="Awaiting review" value={s.pending} to="/admin/appointments?status=PENDING" icon={Clock} tone="amber" />
        <Stat label="Upcoming confirmed" value={s.upcoming} to="/admin/appointments?status=ACCEPTED" icon={CalendarCheck} tone="green" />
        <Stat label="Doctors" value={s.doctors} to="/admin/doctors" icon={Stethoscope} tone="cyan" />
        <Stat label="Patients" value={s.patients} to="/admin/appointments" icon={Users} tone="violet" />
      </div>

      <div className="chart-grid">
        <section className="tile tile-wide">
          <h2 className="tile-title">Booking requests</h2>
          {charts ? <DailyBars data={charts.perDay} /> : <div className="skeleton" style={{ height: 200 }} />}
        </section>
        <section className="tile">
          <h2 className="tile-title">By status</h2>
          {charts ? <StatusDonut data={charts.byStatus} /> : <div className="skeleton" style={{ height: 200 }} />}
        </section>
        <section className="tile">
          <h2 className="tile-title">Busiest departments</h2>
          {charts ? <DepartmentBars data={charts.byDepartment} /> : <div className="skeleton" style={{ height: 200 }} />}
        </section>
      </div>

      <div className="overview-grid">
        <section className="tile">
          <div className="section-title">
            <h2 className="tile-title">Needs review</h2>
            <Link to="/admin/appointments?status=PENDING" className="link-sm">All <ArrowRight size={14} /></Link>
          </div>
          {appts.loading && !appts.data ? (
            <TableSkeleton rows={4} />
          ) : appts.error ? (
            <ErrorBox message={appts.error} onRetry={appts.reload} />
          ) : appts.data.length === 0 ? (
            <Empty icon={CalendarDays} title="You're all caught up">No requests are waiting for review.</Empty>
          ) : (
            <ul className="review-list">
              {appts.data.slice(0, 6).map((a) => (
                <li key={a.id}>
                  <span className="avatar avatar-sm">{a.firstName[0]}{a.lastName[0]}</span>
                  <div className="review-main">
                    <span className="strong">{fullName(a)}</span>
                    <span className="sub">{a.department} · Dr. {a.doctor.lastName}</span>
                  </div>
                  <span className="review-when">{formatDateTime(a.startsAt)}</span>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="tile">
          <div className="section-title">
            <h2 className="tile-title">Latest messages</h2>
            <Link to="/admin/messages" className="link-sm">Inbox <ArrowRight size={14} /></Link>
          </div>
          {messages.loading && !messages.data ? (
            <TableSkeleton rows={3} />
          ) : messages.error ? (
            <ErrorBox message={messages.error} onRetry={messages.reload} />
          ) : messages.data.length === 0 ? (
            <Empty icon={Mail} title="No messages yet" />
          ) : (
            <ul className="msg-mini">
              {messages.data.slice(0, 5).map((m) => (
                <li key={m.id} className={m.read ? "" : "unread"}>
                  <div className="msg-mini-head">
                    <span className="strong">{fullName(m)}</span>
                    <span className="sub">{relativeTime(m.createdAt)}</span>
                  </div>
                  <p>{m.message}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

export default Overview;
