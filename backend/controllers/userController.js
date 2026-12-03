import { clerkClient } from "@clerk/express";
import { catchAsyncErrors } from "../middlewares/catchAsyncErrors.js";
import ErrorHandler from "../middlewares/error.js";
import { prisma } from "../lib/prisma.js";
import { assertEmail, assertPhone, normalizeGender, parseDate } from "../lib/validate.js";
import { DateTime } from "luxon";
import { HOSPITAL_TZ } from "../lib/slots.js";

export const getMe = catchAsyncErrors(async (req, res) => {
  const doctor =
    req.user.role === "DOCTOR" ? await prisma.doctor.findUnique({ where: { userId: req.user.id } }) : null;
  res.json({ success: true, user: req.user, doctor, timezone: HOSPITAL_TZ });
});

export const updateProfile = catchAsyncErrors(async (req, res) => {
  const b = req.body;
  const data = {};
  if (b.phone !== undefined) {
    if (b.phone) assertPhone(b.phone);
    data.phone = String(b.phone).trim() || null;
  }
  if (b.dob !== undefined) data.dob = b.dob ? parseDate(b.dob, "Date of birth") : null;
  if (b.gender !== undefined) data.gender = b.gender ? normalizeGender(b.gender) : null;
  if (b.address !== undefined) data.address = String(b.address).trim() || null;

  const user = await prisma.user.update({ where: { id: req.user.id }, data });
  res.json({ success: true, message: "Profile saved.", user });
});

export const listAdmins = catchAsyncErrors(async (req, res) => {
  const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, orderBy: { createdAt: "asc" } });
  res.json({ success: true, admins });
});

/**
 * Grants admin access by email.
 * - Existing Clerk user: sets publicMetadata.role = "admin" and promotes the local row.
 * - Unknown email: sends a Clerk invitation carrying the admin role.
 */
export const grantAdmin = catchAsyncErrors(async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  assertEmail(email);

  const { data: matches } = await clerkClient.users.getUserList({ emailAddress: [email] });
  const clerkUser = matches?.[0];

  if (!clerkUser) {
    await clerkClient.invitations.createInvitation({
      emailAddress: email,
      publicMetadata: { role: "admin" },
      redirectUrl: process.env.DASHBOARD_URL || undefined,
      ignoreExisting: true,
    });
    return res.status(201).json({
      success: true,
      message: `Invitation sent to ${email}. They'll have admin access after signing up.`,
    });
  }

  await clerkClient.users.updateUserMetadata(clerkUser.id, {
    publicMetadata: { ...clerkUser.publicMetadata, role: "admin" },
  });
  const admin = await prisma.user.upsert({
    where: { clerkId: clerkUser.id },
    update: { role: "ADMIN" },
    create: {
      clerkId: clerkUser.id,
      email,
      firstName: clerkUser.firstName,
      lastName: clerkUser.lastName,
      role: "ADMIN",
    },
  });
  res.json({ success: true, message: `${email} now has admin access.`, admin });
});

export const revokeAdmin = catchAsyncErrors(async (req, res) => {
  const target = await prisma.user.findUnique({ where: { id: req.params.id }, include: { doctor: true } });
  if (!target) throw new ErrorHandler("User not found.", 404);
  if (target.id === req.user.id) throw new ErrorHandler("You can't remove your own admin access.", 400);

  const clerkUser = await clerkClient.users.getUser(target.clerkId).catch(() => null);
  if (clerkUser) {
    await clerkClient.users.updateUserMetadata(clerkUser.id, {
      publicMetadata: { ...clerkUser.publicMetadata, role: null },
    });
  }
  await prisma.user.update({ where: { id: target.id }, data: { role: target.doctor ? "DOCTOR" : "PATIENT" } });
  res.json({ success: true, message: "Admin access removed." });
});

export const getStats = catchAsyncErrors(async (req, res) => {
  const now = new Date();
  const [appointments, pending, upcoming, doctors, unreadMessages, patients] = await Promise.all([
    prisma.appointment.count(),
    prisma.appointment.count({ where: { status: "PENDING", startsAt: { gte: now } } }),
    prisma.appointment.count({ where: { status: "ACCEPTED", startsAt: { gte: now } } }),
    prisma.doctor.count(),
    prisma.message.count({ where: { read: false } }),
    prisma.user.count({ where: { role: "PATIENT" } }),
  ]);

  // Chart data: bookings per day for the last 14 days (by request date, hospital timezone),
  // and the split by department and status for the same window.
  const start = DateTime.now().setZone(HOSPITAL_TZ).startOf("day").minus({ days: 13 });
  const recent = await prisma.appointment.findMany({
    where: { createdAt: { gte: start.toJSDate() } },
    select: { createdAt: true, department: true, status: true },
  });
  const perDay = Array.from({ length: 14 }, (_, i) => ({ date: start.plus({ days: i }).toISODate(), count: 0 }));
  const byDepartment = {};
  const byStatus = { PENDING: 0, ACCEPTED: 0, REJECTED: 0, CANCELLED: 0 };
  for (const a of recent) {
    const key = DateTime.fromJSDate(a.createdAt).setZone(HOSPITAL_TZ).toISODate();
    const bucket = perDay.find((d) => d.date === key);
    if (bucket) bucket.count++;
    byDepartment[a.department] = (byDepartment[a.department] || 0) + 1;
    byStatus[a.status]++;
  }

  res.json({
    success: true,
    stats: { appointments, pending, upcoming, doctors, unreadMessages, patients },
    charts: {
      perDay,
      byDepartment: Object.entries(byDepartment)
        .map(([department, count]) => ({ department, count }))
        .sort((a, b) => b.count - a.count),
      byStatus,
    },
  });
});
