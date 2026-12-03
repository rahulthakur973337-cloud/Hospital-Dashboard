import { prisma } from "./prisma.js";
import { notify } from "./email.js";

const INTERVAL_MS = 10 * 60 * 1000;

/** Emails a reminder for confirmed appointments starting in the next 24 hours (once per appointment). */
export const sendDueReminders = async () => {
  const now = new Date();
  const horizon = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const due = await prisma.appointment.findMany({
    where: { status: "ACCEPTED", reminderSentAt: null, startsAt: { gt: now, lte: horizon } },
    include: { doctor: { select: { firstName: true, lastName: true } } },
    take: 100,
  });
  for (const appointment of due) {
    // Claim first so two server instances never send the same reminder.
    const { count } = await prisma.appointment.updateMany({
      where: { id: appointment.id, reminderSentAt: null },
      data: { reminderSentAt: new Date() },
    });
    if (count) await notify("reminder", appointment);
  }
  return due.length;
};

export const startReminderJob = () => {
  const run = () =>
    sendDueReminders().catch((err) => console.error("[reminders]", err.message || err));
  setTimeout(run, 15_000);
  return setInterval(run, INTERVAL_MS);
};
