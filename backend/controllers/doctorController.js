import cloudinary from "cloudinary";
import { catchAsyncErrors } from "../middlewares/catchAsyncErrors.js";
import ErrorHandler from "../middlewares/error.js";
import { linkDoctorAccount } from "../middlewares/auth.js";
import { prisma } from "../lib/prisma.js";
import { cloudinaryConfigured } from "../lib/config.js";
import { getOpenSlots, hhmmToMinutes, minutesToHHMM, parseDay } from "../lib/slots.js";
import { DEPARTMENTS, assertEmail, assertPhone, normalizeGender, requireFields } from "../lib/validate.js";

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

const publicFields = {
  id: true,
  firstName: true,
  lastName: true,
  department: true,
  gender: true,
  bio: true,
  avatarUrl: true,
  slotMinutes: true,
};

export const listDoctors = catchAsyncErrors(async (req, res) => {
  const { department } = req.query;
  const doctors = await prisma.doctor.findMany({
    where: department ? { department: String(department) } : {},
    orderBy: [{ department: "asc" }, { lastName: "asc" }],
    select: { ...publicFields, _count: { select: { hours: true } } },
  });
  res.json({
    success: true,
    doctors: doctors.map(({ _count, ...d }) => ({ ...d, bookable: _count.hours > 0 })),
  });
});

/** Admin view: includes contact details and whether the doctor has a login. */
export const listDoctorsAdmin = catchAsyncErrors(async (req, res) => {
  const doctors = await prisma.doctor.findMany({
    orderBy: [{ department: "asc" }, { lastName: "asc" }],
    include: { _count: { select: { hours: true } } },
  });
  res.json({
    success: true,
    doctors: doctors.map(({ _count, ...d }) => ({ ...d, hasLogin: Boolean(d.userId), bookable: _count.hours > 0 })),
  });
});

export const getSlots = catchAsyncErrors(async (req, res) => {
  requireFields(req.query, ["date"]);
  const { slots } = await getOpenSlots(req.params.id, parseDay(req.query.date), {
    ignoreAppointmentId: req.query.ignore ? String(req.query.ignore) : undefined,
  });
  res.json({ success: true, slots });
});

export const createDoctor = catchAsyncErrors(async (req, res) => {
  const body = req.body;
  requireFields(body, ["firstName", "lastName", "email", "phone", "department"]);
  assertEmail(body.email);
  assertPhone(body.phone);
  if (!DEPARTMENTS.includes(body.department)) throw new ErrorHandler("Unknown department.", 400);

  let avatar = {};
  const file = req.files?.avatar;
  if (file) {
    if (!IMAGE_TYPES.includes(file.mimetype)) throw new ErrorHandler("Photo must be PNG, JPG or WEBP.", 400);
    if (!cloudinaryConfigured) throw new ErrorHandler("Photo uploads need Cloudinary credentials on the server.", 503);
    const upload = await cloudinary.v2.uploader.upload(file.tempFilePath, {
      folder: "zeecare/doctors",
      transformation: [{ width: 480, height: 480, crop: "fill", gravity: "face" }],
    });
    avatar = { avatarUrl: upload.secure_url, avatarPublicId: upload.public_id };
  }

  const email = body.email.trim().toLowerCase();
  const doctor = await prisma.doctor.create({
    data: {
      firstName: body.firstName.trim(),
      lastName: body.lastName.trim(),
      email,
      phone: String(body.phone).trim(),
      department: body.department,
      gender: body.gender ? normalizeGender(body.gender) : null,
      bio: body.bio?.trim() || null,
      ...avatar,
      // Default availability: weekdays 09:00–17:00. Editable under Hours.
      hours: {
        create: [1, 2, 3, 4, 5].map((weekday) => ({ weekday, startMinute: 9 * 60, endMinute: 17 * 60 })),
      },
    },
  });

  // If this person already has an account, give them the doctor login now.
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) await linkDoctorAccount(existingUser);

  res.status(201).json({ success: true, message: "Doctor added.", doctor });
});

export const deleteDoctor = catchAsyncErrors(async (req, res) => {
  const doctor = await prisma.doctor.findUnique({
    where: { id: req.params.id },
    include: { _count: { select: { appointments: true } } },
  });
  if (!doctor) throw new ErrorHandler("Doctor not found.", 404);
  if (doctor._count.appointments > 0) {
    throw new ErrorHandler("This doctor has appointments on record and can't be removed.", 409);
  }
  await prisma.doctor.delete({ where: { id: doctor.id } });
  if (doctor.userId) {
    await prisma.user.update({ where: { id: doctor.userId }, data: { role: "PATIENT" } });
  }
  if (doctor.avatarPublicId && cloudinaryConfigured) {
    cloudinary.v2.uploader.destroy(doctor.avatarPublicId).catch(() => {});
  }
  res.json({ success: true, message: "Doctor removed." });
});

// ── Working hours ────────────────────────────────────────────────

const serializeHours = (doctor) => ({
  doctorId: doctor.id,
  name: `Dr. ${doctor.firstName} ${doctor.lastName}`,
  slotMinutes: doctor.slotMinutes,
  hours: doctor.hours.map((h) => ({ weekday: h.weekday, start: minutesToHHMM(h.startMinute), end: minutesToHHMM(h.endMinute) })),
});

export const getHours = catchAsyncErrors(async (req, res) => {
  const doctor = await prisma.doctor.findUnique({
    where: { id: req.params.id },
    include: { hours: { orderBy: [{ weekday: "asc" }, { startMinute: "asc" }] } },
  });
  if (!doctor) throw new ErrorHandler("Doctor not found.", 404);
  res.json({ success: true, ...serializeHours(doctor) });
});

/** Replaces the weekly schedule. Body: { slotMinutes, hours: [{ weekday, start: "09:00", end: "12:30" }] } */
export const setHours = catchAsyncErrors(async (req, res) => {
  const slotMinutes = Number(req.body.slotMinutes);
  if (![10, 15, 20, 30, 45, 60].includes(slotMinutes)) throw new ErrorHandler("Slot length must be 10–60 minutes.", 400);
  if (!Array.isArray(req.body.hours)) throw new ErrorHandler("hours must be a list.", 400);

  const blocks = req.body.hours.map((h) => {
    const weekday = Number(h.weekday);
    if (!(weekday >= 1 && weekday <= 7)) throw new ErrorHandler("weekday must be 1–7.", 400);
    const startMinute = hhmmToMinutes(h.start);
    const endMinute = hhmmToMinutes(h.end);
    if (endMinute - startMinute < slotMinutes) throw new ErrorHandler("Each block must fit at least one slot.", 400);
    return { weekday, startMinute, endMinute };
  });

  // No overlapping blocks on the same day
  const byDay = {};
  for (const b of blocks) (byDay[b.weekday] ||= []).push(b);
  for (const list of Object.values(byDay)) {
    list.sort((a, b) => a.startMinute - b.startMinute);
    for (let i = 1; i < list.length; i++) {
      if (list[i].startMinute < list[i - 1].endMinute) throw new ErrorHandler("Hours on the same day overlap.", 400);
    }
  }

  const doctor = await prisma.$transaction(async (tx) => {
    await tx.workingHours.deleteMany({ where: { doctorId: req.params.id } });
    await tx.workingHours.createMany({ data: blocks.map((b) => ({ ...b, doctorId: req.params.id })) });
    return tx.doctor.update({
      where: { id: req.params.id },
      data: { slotMinutes },
      include: { hours: { orderBy: [{ weekday: "asc" }, { startMinute: "asc" }] } },
    });
  });

  res.json({ success: true, message: "Hours saved. Existing bookings are unchanged.", ...serializeHours(doctor) });
});
