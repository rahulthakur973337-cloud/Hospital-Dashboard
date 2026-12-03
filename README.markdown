# ZeeCare — Hospital site & admin dashboard

Three apps in one repo:

| Folder       | What it is                                   | Dev URL                 |
| ------------ | -------------------------------------------- | ----------------------- |
| `backend/`   | Express API, Prisma + Neon Postgres, Clerk   | http://localhost:4000   |
| `frontend/`  | Public patient site (React + Vite)           | http://localhost:5173   |
| `dashboard/` | Staff admin dashboard (React + Vite)         | http://localhost:5174   |

**Stack:** React 18, Vite, Express, Prisma 6, Neon Postgres, Clerk auth, Resend (email), Cloudinary (optional, doctor photos), lucide icons.

## How it works end to end

1. **Patient** signs up on the public site, picks a department → doctor → day → open time slot, and requests it.
   Their phone, date of birth and address are saved for next time (editable under *My details*).
2. They get a "request received" email. Slots are locked in the database, so two people can never book the same time.
3. **Admin** confirms or declines in the dashboard → the patient is emailed either way.
4. 24 hours before a confirmed visit the patient gets a reminder email (background job in the API, every 10 minutes).
5. Up to `CANCEL_CUTOFF_HOURS` before the visit the patient can **cancel or reschedule** from *My appointments*.
   Rescheduling sends it back to *Pending* for re-confirmation.
6. **Doctor** signs in to the dashboard with the email an admin listed them under and gets a clinician view:
   today's list, patient details, earlier visits, visit notes and *Mark as seen*. They can edit their own working hours.

### Routes by role

| App         | Route prefix | Who        | Pages                                                                 |
| ----------- | ------------ | ---------- | --------------------------------------------------------------------- |
| `frontend`  | `/`          | everyone   | Home, `/doctors` (directory), `/about`, `/sign-in`, `/sign-up`        |
| `frontend`  | `/patient`   | patients   | Home (next visit + countdown), `/book` (5-step wizard), `/appointments`, `/profile` |
| `dashboard` | `/admin`     | admins     | Overview (charts), `/appointments` (table or drag-and-drop board), `/doctors`, `/doctors/:id/hours`, `/messages`, `/admins` |
| `dashboard` | `/doctor`    | doctors    | Today, `/week` (calendar), `/hours`                                   |

The dashboard sends each signed-in user to their own area; visiting the other one redirects back.
Both dashboard areas have a command palette (`Ctrl K` / `⌘K`, or `/`), and every app has a light/dark toggle.

### Roles

| Role    | How someone gets it                                                        | Sees                                   |
| ------- | -------------------------------------------------------------------------- | -------------------------------------- |
| Patient | Default for anyone who signs up                                            | Public site, own appointments          |
| Doctor  | Admin adds a doctor with their email; they sign in with that same email    | Dashboard: own schedule, own hours     |
| Admin   | `ADMIN_EMAILS`, or granted from Dashboard → Admins                         | Full dashboard                         |

### Working hours and slots

Each doctor has weekly hours (several blocks per day allowed, e.g. 09:00–12:30 and 13:30–17:00) and a slot length
(10–60 min). New doctors default to weekdays 09:00–17:00. All times are in `HOSPITAL_TZ`, and slot generation
handles daylight-saving changes. Patients can book from `MIN_LEAD_MINUTES` ahead up to `BOOKING_WINDOW_DAYS` out.

---

## 1. Neon (database)

1. Create a project at [neon.tech](https://neon.tech).
2. Click **Connect** and copy two connection strings:
   - the **pooled** one (host contains `-pooler`) → `DATABASE_URL`
   - the **direct** one → `DIRECT_URL` (used by migrations)
3. Put both in `backend/.env`.

## 2. Clerk (auth)

1. Create an application at [clerk.com](https://clerk.com) (email + any social providers you like).
2. From **API keys**, copy:
   - Publishable key → `CLERK_PUBLISHABLE_KEY` in `backend/.env` **and** `VITE_CLERK_PUBLISHABLE_KEY` in `frontend/.env` and `dashboard/.env`
   - Secret key → `CLERK_SECRET_KEY` in `backend/.env`
3. Set `ADMIN_EMAILS` in `backend/.env` to your own email. The first time that address signs in to the
   dashboard it becomes an admin. After that, add more admins from **Dashboard → Admins** (existing users get
   access immediately; new emails receive a Clerk invitation).

Patients and staff use the same Clerk application. Roles live in Postgres (`User.role`) and are mirrored to
Clerk `publicMetadata.role` when granted from the dashboard.

## 3. Resend (email, optional for local dev)

Create an API key at [resend.com](https://resend.com) → `RESEND_API_KEY`. For testing, `onboarding@resend.dev`
can send only to your own Resend account email; verify a domain to send to patients. Without a key the API logs
each email to the console instead, so the whole flow still works locally.

## 4. Run it

```bash
# backend
cd backend
cp .env.example .env        # then fill in values
npm install                 # also runs `prisma generate`
npm run db:migrate -- --name init   # creates tables in Neon
npm run db:seed             # optional: a few sample doctors
npm run dev

# patient site
cd frontend
cp .env.example .env
npm install
npm run dev

# admin dashboard
cd dashboard
cp .env.example .env
npm install
npm run dev
```

Other database scripts: `npm run db:studio` (browse data), `npm run db:push` (sync schema without a migration),
`npm run db:deploy` (apply migrations in production).

## Environment variables

### `backend/.env`

| Variable                 | Required | Notes                                            |
| ------------------------ | -------- | ------------------------------------------------ |
| `DATABASE_URL`           | yes      | Neon pooled connection string                    |
| `DIRECT_URL`             | yes      | Neon direct connection string                    |
| `CLERK_PUBLISHABLE_KEY`  | yes      | `pk_test_…` / `pk_live_…`                        |
| `CLERK_SECRET_KEY`       | yes      | `sk_test_…` / `sk_live_…`                        |
| `ADMIN_EMAILS`           | yes      | Comma separated; promoted to admin on sign-in    |
| `CLOUDINARY_*`           | no       | Needed only for doctor photo uploads             |
| `FRONTEND_URL`, `DASHBOARD_URL` | prod | Allowed CORS origins; `FRONTEND_URL` is also used for links in emails |
| `HOSPITAL_TZ`            | yes      | IANA timezone, e.g. `Asia/Kolkata`           |
| `RESEND_API_KEY`         | no       | Without it, emails are printed to the API console |
| `EMAIL_FROM`             | with Resend | Sender on a domain verified in Resend        |
| `CANCEL_CUTOFF_HOURS`    | no       | Default 24                                       |
| `BOOKING_WINDOW_DAYS`, `MIN_LEAD_MINUTES` | no | Defaults 60 days / 60 minutes           |
| `DISABLE_REMINDERS`      | no       | `true` to turn off the reminder job (e.g. when running several API instances behind a separate cron) |
| `PORT`                   | no       | Defaults to 4000                                 |

### `frontend/.env` and `dashboard/.env`

| Variable                     | Notes                              |
| ---------------------------- | ---------------------------------- |
| `VITE_API_URL`               | e.g. `http://localhost:4000/api/v1` |
| `VITE_CLERK_PUBLISHABLE_KEY` | Same key as the backend            |
| `VITE_HOSPITAL_TZ`           | Same value as `HOSPITAL_TZ`        |
| `VITE_DASHBOARD_URL`         | Patient site only: link to the staff dashboard |

## API

All routes are under `/api/v1`. Authenticated requests send the Clerk session token as `Authorization: Bearer <token>`.

| Method | Path                   | Access   |
| ------ | ---------------------- | -------- |
| GET    | `/config`, `/departments` | public |
| GET    | `/doctors`             | public   |
| GET    | `/doctors/:id/slots?date=YYYY-MM-DD` | public |
| POST   | `/messages`            | public   |
| GET    | `/me`                  | signed in |
| PATCH  | `/me/profile`          | signed in |
| GET    | `/appointments/mine`   | signed in |
| POST   | `/appointments`        | signed in (`doctorId`, `startsAt`, details) |
| POST   | `/appointments/:id/cancel` | owner, before cut-off |
| POST   | `/appointments/:id/reschedule` | owner, before cut-off (`startsAt`) |
| GET    | `/doctor/appointments?date=` | doctor |
| PATCH  | `/doctor/appointments/:id` | doctor (`seen`, `clinicalNotes`) |
| GET    | `/doctor/appointments/:id/history` | doctor |
| GET/PUT | `/doctors/:id/hours`  | admin, or that doctor |
| GET    | `/admin/doctors`       | admin    |
| GET    | `/stats`               | admin    |
| GET    | `/appointments`        | admin    |
| PATCH  | `/appointments/:id`    | admin (status, hasVisited) |
| DELETE | `/appointments/:id`    | admin    |
| POST   | `/doctors`             | admin (multipart, optional `avatar`) |
| DELETE | `/doctors/:id`         | admin    |
| GET    | `/messages`            | admin    |
| PATCH  | `/messages/:id`        | admin (read) |
| DELETE | `/messages/:id`        | admin    |
| GET/POST | `/admins`            | admin    |
| DELETE | `/admins/:id`          | admin    |

`GET /api/health` reports whether the server sees valid Clerk keys.
