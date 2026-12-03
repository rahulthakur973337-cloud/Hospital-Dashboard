// All appointment times are shown in the hospital's timezone, not the visitor's.
export const HOSPITAL_TZ = import.meta.env.VITE_HOSPITAL_TZ || "Asia/Kolkata";

/** e.g. "India Standard Time" */
export const TZ_LABEL =
  new Intl.DateTimeFormat("en-US", { timeZone: HOSPITAL_TZ, timeZoneName: "long" })
    .formatToParts(new Date())
    .find((p) => p.type === "timeZoneName")?.value || HOSPITAL_TZ;

const fmt = (opts) => new Intl.DateTimeFormat(undefined, { timeZone: HOSPITAL_TZ, ...opts });

export const formatDateTime = (iso) =>
  iso ? fmt({ weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)) : "—";
export const formatTime = (iso) => fmt({ hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
export const formatDay = (iso, opts = { day: "numeric" }) => fmt(opts).format(new Date(iso));

/** YYYY-MM-DD for "today + offset days" in the hospital timezone. */
export const hospitalDate = (offsetDays = 0) => {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: HOSPITAL_TZ, year: "numeric", month: "2-digit", day: "2-digit" })
    .format(new Date(Date.now() + offsetDays * 864e5));
  return parts; // en-CA formats as YYYY-MM-DD
};

/** Next `count` calendar days as { iso, weekday, day, month } for a date strip. */
export const nextDays = (count) =>
  Array.from({ length: count }, (_, i) => {
    const iso = hospitalDate(i);
    const d = new Date(`${iso}T12:00:00Z`);
    const label = (opts) => new Intl.DateTimeFormat(undefined, { timeZone: "UTC", ...opts }).format(d);
    return { iso, weekday: label({ weekday: "short" }), day: label({ day: "numeric" }), month: label({ month: "short" }) };
  });
