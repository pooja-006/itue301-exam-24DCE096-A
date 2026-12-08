# MediSlot Clinic Appointment Booking System

CHARUSAT ITUE301 – Advanced Web Development Frameworks practical examination project.

MediSlot uses React + Vite for the frontend and Express + MongoDB for the backend. The frontend connects to the backend for authentication, doctor discovery, booking, appointment management, and doctor availability.

## Requirements

- Node.js 18 or newer
- npm
- MongoDB running locally or a MongoDB connection string

## Configure and run

1. Install dependencies:

   ```sh
   npm --prefix backend install
   npm --prefix frontend install
   ```

2. Create `backend/.env` from `backend/.env.example`. Set `PORT`, `MONGODB_URI`, `CLIENT_URL`, and a private `JWT_SECRET` of at least 32 characters. Keep `.env` private; it is ignored by Git.

3. Start the backend from the project root:

   ```sh
   npm run dev:backend
   ```

   On startup it connects to MongoDB, creates indexes, and inserts three doctor profiles if absent. One seeded doctor is marked unavailable.

4. In a separate terminal, start the frontend from the project root:

   ```sh
   npm run dev:frontend
   ```

   The frontend uses `http://localhost:5000/api` by default. Override it with `VITE_API_BASE_URL` if the backend runs elsewhere.

## Frontend features

- Patient and seeded-doctor registration/login with persisted one-hour JWT sessions.
- Role-protected patient and doctor routes.
- Doctor browsing and controlled appointment booking for available consultation types.
- Appointment list with combined status and visit-type filters; cancellation updates the current list without reloading it.
- Doctor panel for updating weekly UTC availability and confirming/completing appointments.

## API

Application endpoints are under `/api/v1`. Responses use JSON with a `success` field.

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/v1/auth/register` | Public; patient, or doctor using an unclaimed seeded profile email |
| POST | `/api/v1/auth/login` | Public |
| GET | `/api/v1/doctors` | Public; supports `specialization`, `consultationType`, and `isAvailable` filters |
| GET | `/api/v1/doctors/me` | Doctor |
| PATCH | `/api/v1/doctors/:id` | Doctor; update own availability |
| POST | `/api/v1/appointments` | Patient |
| GET | `/api/v1/appointments/my` | Patient or doctor; supports status/type/date filters |
| PATCH | `/api/v1/appointments/:id/cancel` | Owning patient |
| PATCH | `/api/v1/appointments/:id/status` | Assigned doctor |

Send tokens as `Authorization: Bearer <token>`. Doctor profiles can be claimed by registering with the matching seed email (for example `asha.patel@medislot.test`) and a password of your choice. Doctor appointment times and weekly availability use UTC.

## Backend behavior

- Passwords are hashed with bcrypt; JWTs expire after one hour.
- Appointment fees are calculated by the server from the doctor's stored fee.
- Video fees in the frontend are displayed at 80% of the listed doctor fee.
- A unique MongoDB index prevents active bookings for the same doctor and timestamp.
- Patients can cancel their own upcoming booked appointments; doctors can confirm or complete appointments.
