import { clerkClient, getAuth } from "@clerk/express";
import { prisma } from "../lib/prisma.js";
import { adminEmails, clerkConfigured } from "../lib/config.js";
import { catchAsyncErrors } from "./catchAsyncErrors.js";
import ErrorHandler from "./error.js";

const primaryEmail = (clerkUser) =>
  (
    clerkUser.emailAddresses.find((e) => e.id === clerkUser.primaryEmailAddressId) ||
    clerkUser.emailAddresses[0]
  )?.emailAddress?.toLowerCase();

/** Links a user to the Doctor record with the same email (if any) and gives them the DOCTOR role. */
export const linkDoctorAccount = async (user) => {
  if (user.role === "ADMIN") return user;
  const doctor = await prisma.doctor.findUnique({ where: { email: user.email } });
  if (!doctor || (doctor.userId && doctor.userId !== user.id)) return user;
  const [, updated] = await prisma.$transaction([
    prisma.doctor.update({ where: { id: doctor.id }, data: { userId: user.id } }),
    prisma.user.update({ where: { id: user.id }, data: { role: "DOCTOR" } }),
  ]);
  return updated;
};

/**
 * Finds (or creates) the local User row for the signed-in Clerk user.
 * ADMIN when the email is in ADMIN_EMAILS or Clerk publicMetadata.role === "admin";
 * DOCTOR when a Doctor record has the same email; otherwise PATIENT.
 */
const syncUser = async (clerkId) => {
  const existing = await prisma.user.findUnique({ where: { clerkId } });
  if (existing) return existing;

  const clerkUser = await clerkClient.users.getUser(clerkId);
  const email = primaryEmail(clerkUser);
  if (!email) throw new ErrorHandler("Your account has no email address.", 400);

  const isAdmin = adminEmails.includes(email) || clerkUser.publicMetadata?.role === "admin";

  const user = await prisma.user.upsert({
    where: { email },
    update: { clerkId, firstName: clerkUser.firstName, lastName: clerkUser.lastName, ...(isAdmin && { role: "ADMIN" }) },
    create: {
      clerkId,
      email,
      firstName: clerkUser.firstName,
      lastName: clerkUser.lastName,
      role: isAdmin ? "ADMIN" : "PATIENT",
    },
  });
  return linkDoctorAccount(user);
};

export const requireUser = catchAsyncErrors(async (req, res, next) => {
  if (!clerkConfigured) {
    return next(new ErrorHandler("Authentication is not configured on the server (CLERK_SECRET_KEY).", 503));
  }
  const { userId } = getAuth(req);
  if (!userId) return next(new ErrorHandler("Please sign in to continue.", 401));
  req.user = await syncUser(userId);
  next();
});

const requireRole = (...roles) => [
  requireUser,
  (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new ErrorHandler("You don't have access to this.", 403));
    }
    next();
  },
];

export const requireAdmin = requireRole("ADMIN");

/** Signed-in doctor; attaches req.doctor. */
export const requireDoctor = [
  ...requireRole("DOCTOR"),
  catchAsyncErrors(async (req, res, next) => {
    req.doctor = await prisma.doctor.findUnique({ where: { userId: req.user.id } });
    if (!req.doctor) return next(new ErrorHandler("Your account isn't linked to a doctor profile.", 403));
    next();
  }),
];

/** Admin, or the doctor whose id is in req.params.id. */
export const requireAdminOrSelfDoctor = [
  ...requireRole("ADMIN", "DOCTOR"),
  catchAsyncErrors(async (req, res, next) => {
    if (req.user.role === "ADMIN") return next();
    const doctor = await prisma.doctor.findUnique({ where: { userId: req.user.id } });
    if (!doctor || doctor.id !== req.params.id) return next(new ErrorHandler("You can only manage your own hours.", 403));
    next();
  }),
];
