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
- Home page at `/`, with sign-in and registration at `/login`; protected patient routes at `/book` and `/my-appointments`; doctor-only panel at `/doctor`.
- `/appointments` redirects to `/my-appointments` for compatibility.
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
- Appointment fees are calculated by the server from the doctor's base in-person consultation fee; video appointments cost 80%, rounded to the nearest rupee.
- Video fees are calculated as 80% of the doctor's base in-person consultation fee, rounded to the nearest rupee. The backend applies the same rule.
- A unique MongoDB index prevents active bookings for the same doctor and timestamp.
- Patients can cancel their own upcoming booked appointments; doctors can confirm or complete appointments.

## Task 5: doctor cache and appointment event

`GET /api/v1/doctors` uses an in-process `node-cache` entry named `doctors:all` with a 60-second TTL. Every request reports `X-Cache: MISS` when the entry is loaded from MongoDB and `X-Cache: HIT` when it is served from memory. Doctor filters are applied to the cached doctor list. Updating a doctor's availability clears the entry.

After an appointment is saved, the API emits `appointment-booked`. A listener simulates an SMS reminder with a two-second delay and logs ISO timestamps for reminder start and completion. The listener is fire-and-forget: the API returns HTTP 201 without waiting for it. This is a simulation, not an actual SMS integration.

### Manual cache and reminder verification

1. Start MongoDB and the backend. Request `GET http://localhost:5000/api/v1/doctors` twice. Confirm the first response has `X-Cache: MISS` and the second has `X-Cache: HIT`. The same cache entry is used when doctor filters are supplied.
2. Authenticate as a seeded doctor and PATCH `/api/v1/doctors/:id` with `{"isAvailable":false}`. Request the doctor list again and confirm `X-Cache: MISS` and that the updated availability is returned. The following request should be a `HIT`.
3. Authenticate as a patient and POST a valid appointment to `/api/v1/appointments`. Confirm the response is HTTP 201. In the backend terminal, confirm an `SMS reminder started` log followed by an `SMS reminder completed` log for its appointment number, with ISO timestamps. The 201 response should arrive without waiting for the two-second simulation to finish.
4. For three timing pairs, clear the in-process cache before each pair by restarting the backend or successfully PATCHing doctor availability. Measure one doctor-list request (MISS), then immediately measure the next (HIT).

   In PowerShell, run this function twice after each restart; it prints the actual response header and elapsed time:

   ```powershell
   function Measure-DoctorCacheRequest {
     $watch = [Diagnostics.Stopwatch]::StartNew()
     $response = Invoke-WebRequest -Uri "http://localhost:5000/api/v1/doctors"
     $watch.Stop()
     "{0} {1:N2} ms" -f $response.Headers["X-Cache"], $watch.Elapsed.TotalMilliseconds
   }
   Measure-DoctorCacheRequest
   Measure-DoctorCacheRequest
   ```

Local measurements recorded on 2026-12-08 using Node.js 22.18.0 fetch requests to the loopback backend and a local isolated MongoDB database. Cache entries were invalidated with an authenticated doctor availability PATCH between pairs. These are environment-specific request round-trip times, not production performance guarantees.

| Trial | MISS time (ms) | HIT time (ms) |
| --- | ---: | ---: |
| 1 | 7.08 | 4.64 |
| 2 | 5.23 | 1.93 |
| 3 | 3.97 | 1.81 |

In the same local test, an appointment POST returned HTTP 201 in 11 ms in the backend request log (12.09 ms client-measured). The reminder logged a start at `2026-12-08T09:02:47.918Z` and completion at `2026-12-08T09:02:49.933Z`, about 2.015 seconds later.

### Scaling to three backend instances

- `node-cache` is local to one process. With three instances, use Redis or another distributed cache so all instances share `doctors:all`; publish invalidations to all instances or update the shared entry atomically when availability changes.
- The in-process `EventEmitter` only reaches listeners in the instance that handled the request. Use a shared message queue (for example, Redis Streams, RabbitMQ, or a managed queue) for durable reminders, with idempotent consumers so retries do not send duplicates.
- Simultaneous bookings must be protected by the database, not an in-memory lock. The unique MongoDB index on the active doctor/time slot provides a cross-instance constraint; duplicate-key conflicts are returned as HTTP 409.
