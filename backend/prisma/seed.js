// Seeds a few doctors so the booking form has something to show.
// Run with: npm run db:seed
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const doctors = [
  { firstName: "Amara", lastName: "Okafor", department: "Cardiology", gender: "FEMALE" },
  { firstName: "Daniel", lastName: "Reyes", department: "Orthopedics", gender: "MALE" },
  { firstName: "Priya", lastName: "Natarajan", department: "Pediatrics", gender: "FEMALE" },
  { firstName: "Tomas", lastName: "Lindqvist", department: "Neurology", gender: "MALE" },
  { firstName: "Hana", lastName: "Sato", department: "Dermatology", gender: "FEMALE" },
  { firstName: "Yusuf", lastName: "Haddad", department: "ENT", gender: "MALE" },
];

for (const [i, d] of doctors.entries()) {
  const email = `${d.firstName}.${d.lastName}@zeecare.example`.toLowerCase();
  await prisma.doctor.upsert({
    where: { email },
    update: {},
    create: {
      ...d,
      email,
      phone: `+1 555 010 ${String(i + 10).padStart(4, "0")}`,
      slotMinutes: 20,
      // Mon–Fri, 09:00–12:30 and 13:30–17:00
      hours: {
        create: [1, 2, 3, 4, 5].flatMap((weekday) => [
          { weekday, startMinute: 9 * 60, endMinute: 12 * 60 + 30 },
          { weekday, startMinute: 13 * 60 + 30, endMinute: 17 * 60 },
        ]),
      },
    },
  });
}

console.log(`Seeded ${doctors.length} doctors.`);
await prisma.$disconnect();
