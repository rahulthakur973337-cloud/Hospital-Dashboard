import "dotenv/config";
import cloudinary from "cloudinary";
import app from "./app.js";
import { cloudinaryConfigured } from "./lib/config.js";
import { emailConfigured } from "./lib/email.js";
import { startReminderJob } from "./lib/reminders.js";
import { HOSPITAL_TZ } from "./lib/slots.js";

if (cloudinaryConfigured) {
  cloudinary.v2.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`API listening on http://localhost:${port} (timezone ${HOSPITAL_TZ})`);
  if (!emailConfigured) console.warn("[email] RESEND_API_KEY not set — emails will be logged instead of sent.");
  if (process.env.DISABLE_REMINDERS !== "true") startReminderJob();
});
