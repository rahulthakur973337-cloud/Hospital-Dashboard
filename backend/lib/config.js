const looksReal = (value, prefix) =>
  Boolean(value) && value.startsWith(prefix) && !value.includes("placeholder") && !value.includes("xxxx");

export const clerkConfigured =
  looksReal(process.env.CLERK_SECRET_KEY, "sk_") &&
  looksReal(process.env.CLERK_PUBLISHABLE_KEY, "pk_");

export const cloudinaryConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET &&
    !process.env.CLOUDINARY_CLOUD_NAME.includes("your_")
);

// Comma separated list of emails that are promoted to ADMIN on first sign-in.
export const adminEmails = (process.env.ADMIN_EMAILS || "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export const allowedOrigins = [
  process.env.FRONTEND_URL,
  process.env.DASHBOARD_URL,
  "http://localhost:5173",
  "http://localhost:5174",
]
  .filter(Boolean)
  .map((o) => o.replace(/\/$/, ""));
