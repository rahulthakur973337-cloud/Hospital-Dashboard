import { STATUS_LABEL } from "../lib/format";

export const PageHeader = ({ title, description, actions }) => (
  <header className="page-header">
    <div>
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </div>
    {actions && <div className="page-actions">{actions}</div>}
  </header>
);

export const StatusBadge = ({ status }) => (
  <span className={`badge badge-${status.toLowerCase()}`}>{STATUS_LABEL[status]}</span>
);

export const Empty = ({ icon: Icon, title, children }) => (
  <div className="empty">
    {Icon && (
      <span className="empty-icon">
        <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
      </span>
    )}
    <strong>{title}</strong>
    {children && <p>{children}</p>}
  </div>
);

export const ErrorBox = ({ message, onRetry }) => (
  <div className="error-box" role="alert">
    <span>{message}</span>
    {onRetry && (
      <button className="btn btn-ghost btn-sm" onClick={onRetry}>
        Retry
      </button>
    )}
  </div>
);

export const TableSkeleton = ({ rows = 5 }) => (
  <div className="card">
    {Array.from({ length: rows }, (_, i) => (
      <div key={i} className="skeleton-row">
        <span className="skeleton" style={{ width: "28%" }} />
        <span className="skeleton" style={{ width: "18%" }} />
        <span className="skeleton" style={{ width: "22%" }} />
      </div>
    ))}
  </div>
);
