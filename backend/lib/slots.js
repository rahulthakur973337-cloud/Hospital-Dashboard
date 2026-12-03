import { DateTime } from "luxon";
import { prisma } from "./prisma.js";
import ErrorHandler from "../middlewares/error.js";

export const HOSPITAL_TZ = process.env.HOSPITAL_TZ || "Asia/Kolkata";
export const BOOKING_WINDOW_DAYS = Number(process.env.BOOKING_WINDOW_DAYS || 60);
export const MIN_LEAD_MINUTES = Number(process.env.MIN_LEAD_MINUTES || 60);
export const CANCEL_CUTOFF_HOURS = Number(process.env.CANCEL_CUTOFF_HOURS || 24);

export const ACTIVE_STATUSES = ["PENDING", "ACCEPTED"];

export const slotLockFor = (doctorId, startsAt) => `${doctorId}:${new Date(startsAt).toISOString()}`;

export const minutesToHHMM = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export const hhmmToMinutes = (s) => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(s));
  if (!match) throw new ErrorHandler(`"${s}" isn't a valid time (use HH:MM).`, 400);
  const value = Number(match[1]) * 60 + Number(match[2]);
  if (value < 0 || value > 24 * 60) throw new ErrorHandler(`"${s}" is out of range.`, 400);
  return value;
};

/** Parses YYYY-MM-DD as a calendar day in the hospital's timezone. */
export const parseDay = (value) => {
  const day = DateTime.fromISO(String(value), { zone: HOSPITAL_TZ }).startOf("day");
  if (!day.isValid) throw new ErrorHandler("Date must be YYYY-MM-DD.", 400);
  return day;
};

/**
 * Open slots for one doctor on one day.
 * @param {string} doctorId
 * @param {DateTime} day start of day in HOSPITAL_TZ
 * @param {{ ignoreAppointmentId?: string }} [opts] ignore an existing booking (used when rescheduling)
 */
export const getOpenSlots = async (doctorId, day, opts = {}) => {
  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    include: { hours: { where: { weekday: day.weekday }, orderBy: { startMinute: "asc" } } },
  });
  if (!doctor) throw new ErrorHandler("Doctor not found.", 404);

  const now = DateTime.now().setZone(HOSPITAL_TZ);
  const earliest = now.plus({ minutes: MIN_LEAD_MINUTES });
  const latestDay = now.startOf("day").plus({ days: BOOKING_WINDOW_DAYS });
  if (day > latestDay || day.endOf("day") < now) return { doctor, slots: [] };

  const taken = await prisma.appointment.findMany({
    where: {
      doctorId,
      status: { in: ACTIVE_STATUSES },
      startsAt: { gte: day.toJSDate(), lt: day.plus({ days: 1 }).toJSDate() },
      ...(opts.ignoreAppointmentId && { id: { not: opts.ignoreAppointmentId } }),
    },
    select: { startsAt: true },
  });
  const takenSet = new Set(taken.map((a) => a.startsAt.toISOString()));

  const slots = [];
  for (const block of doctor.hours) {
    for (let m = block.startMinute; m + doctor.slotMinutes <= block.endMinute; m += doctor.slotMinutes) {
      // set() keeps wall-clock time correct on daylight-saving change days
      const start = day.set({ hour: Math.floor(m / 60), minute: m % 60 });
      if (start < earliest) continue;
      const iso = start.toUTC().toISO();
      if (takenSet.has(new Date(iso).toISOString())) continue;
      slots.push({
        startsAt: iso,
        endsAt: start.plus({ minutes: doctor.slotMinutes }).toUTC().toISO(),
        label: start.toFormat("HH:mm"),
      });
    }
  }
  return { doctor, slots };
};

/** Throws unless `startsAt` is currently an open slot for the doctor. Returns { doctor, slot }. */
export const assertOpenSlot = async (doctorId, startsAt, opts) => {
  const start = DateTime.fromISO(String(startsAt), { zone: HOSPITAL_TZ });
  if (!start.isValid) throw new ErrorHandler("Pick a time slot.", 400);
  const { doctor, slots } = await getOpenSlots(doctorId, start.startOf("day"), opts);
  const slot = slots.find((s) => new Date(s.startsAt).getTime() === start.toMillis());
  if (!slot) throw new ErrorHandler("That time is no longer available. Please pick another slot.", 409);
  return { doctor, slot };
};

export const formatWhen = (date) =>
  DateTime.fromJSDate(new Date(date)).setZone(HOSPITAL_TZ).toFormat("cccc d LLLL yyyy 'at' HH:mm");
