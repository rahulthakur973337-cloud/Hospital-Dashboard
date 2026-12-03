import validator from "validator";
import ErrorHandler from "../middlewares/error.js";

export const GENDERS = ["MALE", "FEMALE", "OTHER"];
export const STATUSES = ["PENDING", "ACCEPTED", "REJECTED", "CANCELLED"];
export const DEPARTMENTS = [
  "Pediatrics",
  "Orthopedics",
  "Cardiology",
  "Neurology",
  "Oncology",
  "Radiology",
  "Physical Therapy",
  "Dermatology",
  "ENT",
];

export const requireFields = (body, fields) => {
  const missing = fields.filter((f) => body[f] === undefined || String(body[f]).trim() === "");
  if (missing.length) {
    throw new ErrorHandler(`Missing required field${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}`, 400);
  }
};

export const assertEmail = (email) => {
  if (!validator.isEmail(String(email))) throw new ErrorHandler("Enter a valid email address.", 400);
};

export const assertPhone = (phone) => {
  const digits = String(phone).replace(/[^\d]/g, "");
  if (digits.length < 7 || digits.length > 15) throw new ErrorHandler("Enter a valid phone number.", 400);
};

export const parseDate = (value, label) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw new ErrorHandler(`${label} is not a valid date.`, 400);
  return d;
};

export const normalizeGender = (g) => {
  const value = String(g || "").toUpperCase();
  if (!GENDERS.includes(value)) throw new ErrorHandler("Gender must be Male, Female or Other.", 400);
  return value;
};
