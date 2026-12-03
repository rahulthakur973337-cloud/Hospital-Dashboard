import { DateTime } from "luxon";
import { catchAsyncErrors } from "../middlewares/catchAsyncErrors.js";
import ErrorHandler from "../middlewares/error.js";
import { prisma } from "../lib/prisma.js";
import { notify } from "../lib/email.js";
import {
  ACTIVE_STATUSES,
  CANCEL_CUTOFF_HOURS,
  HOSPITAL_TZ,
  assertOpenSlot,
  parseDay,
  slotLockFor,
} from "../lib/slots.js";
import {
  STATUSES,
  assertEmail,
  assertPhone,
  normalizeGender,
  parseDate,
  requireFields,
} from "../lib/validate.js";

const doctorSelect = { select: { id: true, firstName: true, lastName: true, department: true } };

const slotTaken = (err) => {
  if (err.code === "P2002") throw new ErrorHandler("That time was just taken. Please pick another slot.", 409);
  throw err;
};

export const createAppointment = catchAsyncErrors(async (req, res) => {
  const body = req.body;
  requireFields(body, ["firstName", "lastName", "email", "phone", "dob", "gender", "address", "doctorId", "startsAt"]);
  assertEmail(body.email);
  assertPhone(body.phone);

  const { doctor, slot } = await assertOpenSlot(body.doctorId, body.startsAt);
  const patient = {
    phone: String(body.phone).trim(),
    dob: parseDate(body.dob, "Date of birth"),
    gender: normalizeGender(body.gender),
    address: body.address.trim(),
  };

  const appointment = await prisma.appointment
    .create({
      data: {
        patientId: req.user.id,
        doctorId: doctor.id,
        department: doctor.department,
        firstName: body.firstName.trim(),
        lastName: body.lastName.trim(),
        email: body.email.trim().toLowerCase(),
        ...patient,
        startsAt: new Date(slot.startsAt),
        endsAt: new Date(slot.endsAt),
        slotLock: slotLockFor(doctor.id, slot.startsAt),
        hasVisited: Boolean(body.hasVisited),
        notes: body.notes?.trim() || null,
      },
      include: { doctor: doctorSelect },
    })
    .catch(slotTaken);

  if (body.saveProfile) {
    await prisma.user.update({ where: { id: req.user.id }, data: patient });
  }

  notify("requested", appointment);
  res.status(201).json({ success: true, message: "Appointment requested.", appointment });
});

export const getMyAppointments = catchAsyncErrors(async (req, res) => {
  const appointments = await prisma.appointment.findMany({
    where: { patientId: req.user.id },
    orderBy: { startsAt: "desc" },
    include: { doctor: doctorSelect },
  });
  res.json({ success: true, appointments, cancelCutoffHours: CANCEL_CUTOFF_HOURS });
});

/** Loads the caller's own active appointment and enforces the cancellation cut-off. */
const loadOwnChangeable = async (req) => {
  const appointment = await prisma.appointment.findUnique({
    where: { id: req.params.id },
    include: { doctor: doctorSelect },
  });
  if (!appointment || appointment.patientId !== req.user.id) throw new ErrorHandler("Appointment not found.", 404);
  if (!ACTIVE_STATUSES.includes(appointment.status)) throw new ErrorHandler("This appointment can't be changed.", 400);
  const hoursLeft = (appointment.startsAt.getTime() - Date.now()) / 36e5;
  if (hoursLeft < CANCEL_CUTOFF_HOURS) {
    throw new ErrorHandler(
      `Appointments can only be changed online up to ${CANCEL_CUTOFF_HOURS} hours before. Please call us instead.`,
      400
    );
  }
  return appointment;
};

export const cancelMyAppointment = catchAsyncErrors(async (req, res) => {
  await loadOwnChangeable(req);
  const appointment = await prisma.appointment.update({
    where: { id: req.params.id },
    data: { status: "CANCELLED", slotLock: null },
    include: { doctor: doctorSelect },
  });
  notify("cancelled", appointment);
  res.json({ success: true, message: "Appointment cancelled.", appointment });
});

export const rescheduleMyAppointment = catchAsyncErrors(async (req, res) => {
  requireFields(req.body, ["startsAt"]);
  const current = await loadOwnChangeable(req);
  const { slot } = await assertOpenSlot(current.doctorId, req.body.startsAt, { ignoreAppointmentId: current.id });

  const appointment = await prisma.appointment
    .update({
      where: { id: current.id },
      data: {
        startsAt: new Date(slot.startsAt),
        endsAt: new Date(slot.endsAt),
        slotLock: slotLockFor(current.doctorId, slot.startsAt),
        status: "PENDING",
        reminderSentAt: null,
      },
      include: { doctor: doctorSelect },
    })
    .catch(slotTaken);

  notify("rescheduled", appointment);
  res.json({ success: true, message: "Appointment moved. We'll confirm the new time.", appointment });
});

// ── Admin ────────────────────────────────────────────────────────

export const getAllAppointments = catchAsyncErrors(async (req, res) => {
  const { status } = req.query;
  const where = status && STATUSES.includes(String(status).toUpperCase()) ? { status: String(status).toUpperCase() } : {};
  const appointments = await prisma.appointment.findMany({
    where,
    orderBy: [{ startsAt: "asc" }],
    include: { doctor: doctorSelect },
  });
  res.json({ success: true, appointments });
});

export const updateAppointment = catchAsyncErrors(async (req, res) => {
  const current = await prisma.appointment.findUnique({ where: { id: req.params.id } });
  if (!current) throw new ErrorHandler("Appointment not found.", 404);

  const data = {};
  if (req.body.status !== undefined) {
    const status = String(req.body.status).toUpperCase();
    if (!STATUSES.includes(status)) throw new ErrorHandler("Invalid status.", 400);
    data.status = status;
    // Release the slot when declined/cancelled, re-claim it when reopened.
    data.slotLock = ACTIVE_STATUSES.includes(status) ? slotLockFor(current.doctorId, current.startsAt) : null;
  }
  if (req.body.hasVisited !== undefined) data.hasVisited = Boolean(req.body.hasVisited);
  if (!Object.keys(data).length) throw new ErrorHandler("Nothing to update.", 400);

  const appointment = await prisma.appointment
    .update({ where: { id: current.id }, data, include: { doctor: doctorSelect } })
    .catch((err) => {
      if (err.code === "P2002") throw new ErrorHandler("Another booking now holds this time slot.", 409);
      throw err;
    });

  if (data.status && data.status !== current.status && appointment.startsAt > new Date()) {
    if (data.status === "ACCEPTED") notify("confirmed", appointment);
    if (data.status === "REJECTED") notify("declined", appointment);
    if (data.status === "CANCELLED") notify("cancelled", appointment);
  }
  res.json({ success: true, message: "Appointment updated.", appointment });
});

export const deleteAppointment = catchAsyncErrors(async (req, res) => {
  await prisma.appointment.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: "Appointment deleted." });
});

// ── Doctor portal ────────────────────────────────────────────────

/** ?date=YYYY-MM-DD (default today) and optional ?days=N (1–14) for a week view. */
export const getDoctorDay = catchAsyncErrors(async (req, res) => {
  const day = req.query.date ? parseDay(req.query.date) : DateTime.now().setZone(HOSPITAL_TZ).startOf("day");
  const days = Math.min(Math.max(Number(req.query.days) || 1, 1), 14);
  const appointments = await prisma.appointment.findMany({
    where: {
      doctorId: req.doctor.id,
      status: { in: ACTIVE_STATUSES },
      startsAt: { gte: day.toJSDate(), lt: day.plus({ days }).toJSDate() },
    },
    orderBy: { startsAt: "asc" },
  });
  res.json({ success: true, date: day.toISODate(), days, appointments });
});

export const updateDoctorAppointment = catchAsyncErrors(async (req, res) => {
  const current = await prisma.appointment.findUnique({ where: { id: req.params.id } });
  if (!current || current.doctorId !== req.doctor.id) throw new ErrorHandler("Appointment not found.", 404);

  const data = {};
  if (req.body.seen !== undefined) data.seenAt = req.body.seen ? new Date() : null;
  if (req.body.clinicalNotes !== undefined) data.clinicalNotes = String(req.body.clinicalNotes).trim() || null;
  if (!Object.keys(data).length) throw new ErrorHandler("Nothing to update.", 400);

  const appointment = await prisma.appointment.update({ where: { id: current.id }, data });
  res.json({ success: true, appointment });
});

/** Earlier visits by the same patient, for the doctor's context. */
export const getPatientHistory = catchAsyncErrors(async (req, res) => {
  const current = await prisma.appointment.findUnique({ where: { id: req.params.id } });
  if (!current || current.doctorId !== req.doctor.id) throw new ErrorHandler("Appointment not found.", 404);
  const history = await prisma.appointment.findMany({
    where: { patientId: current.patientId, id: { not: current.id }, seenAt: { not: null } },
    orderBy: { startsAt: "desc" },
    take: 10,
    include: { doctor: doctorSelect },
  });
  res.json({ success: true, history });
});
