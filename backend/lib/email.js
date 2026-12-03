import { formatWhen } from "./slots.js";

const apiKey = process.env.RESEND_API_KEY;
const from = process.env.EMAIL_FROM || "ZeeCare <onboarding@resend.dev>";
const siteUrl = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");

export const emailConfigured = Boolean(apiKey && apiKey.startsWith("re_") && !apiKey.includes("placeholder"));

const escape = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const layout = (heading, paragraphs, cta) => `
<div style="font-family:Arial,Helvetica,sans-serif;color:#1b1f1d;max-width:520px;margin:0 auto;padding:24px">
  <p style="font-weight:bold;font-size:18px;margin:0 0 24px">ZeeCare</p>
  <h1 style="font-size:20px;margin:0 0 16px">${escape(heading)}</h1>
  ${paragraphs.map((p) => `<p style="font-size:15px;line-height:1.5;margin:0 0 12px">${p}</p>`).join("")}
  ${cta ? `<p style="margin:24px 0"><a href="${cta.href}" style="background:#1d5c47;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;font-weight:bold">${escape(cta.label)}</a></p>` : ""}
  <p style="font-size:12px;color:#646b67;margin-top:32px">ZeeCare Medical Institute · If you need urgent help, call your local emergency number.</p>
</div>`;

/** Sends through Resend's HTTP API. Never throws — email failures must not break the request. */
export const sendEmail = async ({ to, subject, html }) => {
  if (!emailConfigured) {
    console.log(`[email:dev] to=${to} subject="${subject}" (set RESEND_API_KEY to send for real)`);
    return;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject, html }),
    });
    if (!res.ok) console.error("[email] Resend error", res.status, await res.text());
  } catch (err) {
    console.error("[email] failed", err);
  }
};

const visitLine = (a) =>
  `<strong>${escape(a.department)}</strong> with <strong>Dr. ${escape(a.doctor.firstName)} ${escape(a.doctor.lastName)}</strong> on <strong>${escape(formatWhen(a.startsAt))}</strong>.`;

const manageCta = { href: `${siteUrl}/appointments`, label: "View my appointments" };

const templates = {
  requested: (a) => ({
    subject: "We've received your appointment request",
    html: layout(`Thanks, ${a.firstName}`, [
      `We've received your request for ${visitLine(a)}`,
      "Our scheduling team will confirm it within one working day.",
    ], manageCta),
  }),
  confirmed: (a) => ({
    subject: "Your appointment is confirmed",
    html: layout("Your appointment is confirmed", [
      `See you for ${visitLine(a)}`,
      "Please arrive 15 minutes early with photo ID and a list of any medicines you take.",
    ], manageCta),
  }),
  declined: (a) => ({
    subject: "We couldn't confirm your appointment",
    html: layout("We couldn't confirm your appointment", [
      `Unfortunately we're unable to see you for ${visitLine(a)}`,
      "Please choose another time, or call us and we'll help find one.",
    ], { href: `${siteUrl}/book`, label: "Book another time" }),
  }),
  cancelled: (a) => ({
    subject: "Your appointment has been cancelled",
    html: layout("Appointment cancelled", [`Your appointment for ${visitLine(a)} has been cancelled.`], {
      href: `${siteUrl}/book`,
      label: "Book again",
    }),
  }),
  rescheduled: (a) => ({
    subject: "Your new appointment time",
    html: layout("Appointment moved", [
      `Your appointment is now ${visitLine(a)}`,
      "We'll confirm the new time shortly.",
    ], manageCta),
  }),
  reminder: (a) => ({
    subject: "Reminder: your appointment tomorrow",
    html: layout(`See you soon, ${a.firstName}`, [
      `This is a reminder of your appointment: ${visitLine(a)}`,
      "If you can no longer make it, please cancel so someone else can have the slot.",
    ], manageCta),
  }),
};

/** @param {keyof typeof templates} kind  @param appointment must include `doctor` */
export const notify = (kind, appointment) => sendEmail({ to: appointment.email, ...templates[kind](appointment) });
