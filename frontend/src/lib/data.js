import { Baby, Bone, Brain, Ear, HandHeart, HeartPulse, Microscope, ScanLine, Sun } from "lucide-react";

export const DEPARTMENTS = [
  { name: "Pediatrics", icon: Baby, blurb: "Newborn checks through to adolescent care." },
  { name: "Orthopedics", icon: Bone, blurb: "Joints, fractures, spine and sports injuries." },
  { name: "Cardiology", icon: HeartPulse, blurb: "Heart rhythm, blood pressure and cardiac imaging." },
  { name: "Neurology", icon: Brain, blurb: "Headache, epilepsy, stroke follow-up and nerve studies." },
  { name: "Oncology", icon: Microscope, blurb: "Diagnosis, treatment planning and survivorship clinics." },
  { name: "Radiology", icon: ScanLine, blurb: "X-ray, ultrasound, CT and MRI with same-week reporting." },
  { name: "Physical Therapy", icon: HandHeart, blurb: "Rehabilitation after surgery, injury or illness." },
  { name: "Dermatology", icon: Sun, blurb: "Skin, hair and nail conditions, including mole checks." },
  { name: "ENT", icon: Ear, blurb: "Ear, nose and throat, hearing tests and sinus care." },
];

export const CONTACT = {
  phone: "(555) 010-0100",
  emergency: "(555) 010-0911",
  email: "hello@zeecare.example",
  address: ["214 Harbor Street", "Springfield, ST 40210"],
};

export const HOURS = [
  ["Outpatient clinics", "Mon–Fri, 8:00–19:00"],
  ["Saturday clinics", "9:00–14:00"],
  ["Emergency department", "Open 24 hours"],
  ["Visiting hours", "Daily, 10:00–20:00"],
];

export const STATUS_LABEL = { PENDING: "Pending", ACCEPTED: "Confirmed", REJECTED: "Declined", CANCELLED: "Cancelled" };

export const formatDate = (value, opts = { day: "numeric", month: "short", year: "numeric" }) =>
  value ? new Date(value).toLocaleDateString(undefined, { timeZone: "UTC", ...opts }) : "—";
