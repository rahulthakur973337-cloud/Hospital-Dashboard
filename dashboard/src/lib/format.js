export const DEPARTMENTS = [
  "Pediatrics",
  "Orthopedics",
  "Cardiology",
  "Neurology",
  "Oncology",
  "Radiology",
  "Physical Therapy",
  "Dermatology",
  "ENT",
];

export const STATUS_LABEL = { PENDING: "Pending", ACCEPTED: "Confirmed", REJECTED: "Declined", CANCELLED: "Cancelled" };

export const formatDate = (value, opts = { day: "numeric", month: "short", year: "numeric" }) =>
  value ? new Date(value).toLocaleDateString(undefined, { timeZone: "UTC", ...opts }) : "—";

export const relativeTime = (value) => {
  const diff = (Date.now() - new Date(value).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`;
  return formatDate(value);
};

export const fullName = (p) => [p?.firstName, p?.lastName].filter(Boolean).join(" ") || "—";
export const initials = (p) => `${p?.firstName?.[0] || ""}${p?.lastName?.[0] || ""}`.toUpperCase() || "?";
