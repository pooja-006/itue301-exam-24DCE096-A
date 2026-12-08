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

2. Create `backend/.env` from `backend/.env.example`. Set `PORT`, `MONGODB_URI`, `CLIENT_URL`, and a private `JWT_SECRET` of at least 32 characters. `CLIENT_URL` accepts comma-separated origins; during development, localhost Vite ports 5173–5199 are also accepted. Keep `.env` private; it is ignored by Git.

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

- Patient registration and login; doctor access is provisioned by linking a user to a doctor profile in MongoDB. Login sessions use one-hour JWTs.
- Home page at `/`, with sign-in and registration at `/login`; protected patient routes at `/book` and `/my-appointments`; doctor-only panel at `/doctor`.
- `/appointments` redirects to `/my-appointments` for compatibility.
- Doctor browsing and controlled appointment booking for available consultation types.
- Appointment list with combined status and visit-type filters; cancellation updates the current list without reloading it.
- Doctor panel for updating weekly UTC availability and confirming/completing appointments.

### Provision a doctor login for local testing

The register endpoint always creates a patient and ignores any supplied `role`. To attach a login to one of the seeded doctor profiles:

1. Register a user with the exact email of an unclaimed seeded doctor profile.
2. In `mongosh` connected to the configured database, link the user and promote the role:

   ```javascript
   const email = "asha.patel@medislot.test";
   const user = db.users.findOne({ email });
   const doctor = db.doctors.findOne({ email });
   if (!user || !doctor) throw new Error("Register the user and choose a seeded doctor email first.");
   db.users.updateOne({ _id: user._id }, { $set: { role: "doctor" } });
   db.doctors.updateOne({ _id: doctor._id }, { $set: { user: user._id } });
   ```

3. Sign in again so the JWT contains the `doctor` role. Configure weekly hours and enable **Accepting appointments** in Doctor Panel.

Seeded doctor profile emails, names, and fees are defined in `backend/src/config/seedDoctors.js`. The video fee is calculated as 80% of the base in-person consultation fee. Available test emails:

- `asha.patel@medislot.test`
- `rohan.shah@medislot.test`
- `mira.desai@medislot.test`

## Task 2: API consumption and lazy loading

The frontend API client uses `VITE_API_BASE_URL` (default: `http://localhost:5000/api`) and adds the stored token as a Bearer authorization header. `MyAppointmentsPage` loads `/v1/appointments/my` in `useEffect`, displays loading/error states, logs out and returns to `/` on 401, and applies status and visit-type filters to the loaded array. Booking and cancellation use the API; cancellation updates the current list from the PATCH response without refetching.

`DoctorPanel` is imported with `React.lazy` and rendered inside `Suspense`. It is only accessible to doctors; the fallback text is “Loading doctor tools...”.

### Production bundle comparison

Both measurements use `npm run build` with Vite 6.4.6 and the same project sources; the baseline temporarily used an eager `DoctorPanel` import. The after-build keeps the panel in its own lazy chunk, fetched when the doctor route is opened.

| Build | Main JS bundle | Main gzip | DoctorPanel chunk |
| --- | ---: | ---: | ---: |
| Before lazy loading (eager import) | 247.73 kB | 82.20 kB | Included in main bundle |
| After lazy loading (`React.lazy`) | 243.43 kB | 81.58 kB | 5.74 kB (1.95 kB gzip) |

## API

Application endpoints are under `/api/v1`. Responses use JSON with a `success` field.

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/v1/auth/register` | Public; always creates a patient account and ignores `role` |
| POST | `/api/v1/auth/login` | Public |
| GET | `/api/v1/doctors` | Public; supports `specialization`, `consultationType`, and `isAvailable` filters |
| GET | `/api/v1/doctors/me` | Doctor |
| PATCH | `/api/v1/doctors/:id` | Doctor; update own availability |
| POST | `/api/v1/appointments` | Patient |
| GET | `/api/v1/appointments/my` | Patient; supports status/type/date filters |
| GET | `/api/v1/appointments/doctor` | Doctor; lists the logged-in doctor's appointments |
| PATCH | `/api/v1/appointments/:id/cancel` | Owning patient |
| PATCH | `/api/v1/appointments/:id/status` | Assigned doctor |

Send tokens as `Authorization: Bearer <token>`. Appointment booking accepts `doctorId`, `date` (`YYYY-MM-DD`), `timeSlot` (`09:00` through `16:00` in hourly slots), and `visitType` (`in-person` or `video`). Doctor appointment times and weekly availability use UTC.

## Backend behavior

- Registration always creates a patient and ignores a client-supplied role. Passwords are hashed with bcrypt; login JWTs contain `id` and `role` and expire after one hour.
- `requestLogger` logs method, path, final status, and response time for every request. Appointment body validation runs before authentication/database lookup; invalid requests receive HTTP 400.
- Unknown routes and unhandled errors return `{ "success": false, "message": "..." }` without stack traces. Cancelling someone else's appointment returns HTTP 403.
- Appointment fees are calculated by the server from the doctor's base in-person consultation fee; video appointments cost 80%, rounded to the nearest rupee.
- A unique MongoDB index prevents active bookings for the same doctor and timestamp.
- Patients can cancel their own upcoming booked appointments; doctors can confirm or complete appointments.

### Richardson Maturity Model

The API reaches Level 2: it uses resource-based URLs, HTTP methods, and meaningful status codes.
It does not reach Level 3 because responses do not include hypermedia links or actions (HATEOAS).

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
