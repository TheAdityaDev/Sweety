# Sweety

A private, responsive blood glucose journal built with React, Node.js/Express and PostgreSQL. It records up to four measurements per day and calculates daily, month-to-date and previous-calendar-month reports. This is an assignment/demo app, not a medical device or a clinical recommendations system. Use synthetic data only.

![Patient dashboard](docs/screenshots/02-dashboard.png)

## Features

- Patient registration/login with bcrypt password hashing, signed HttpOnly cookies, logout, authorization and clear errors.
- Add, view, edit and delete readings. Server validation and database constraints protect data integrity.
- Daily reports with readings by slot, month-to-date reports, and previous full month reports. Each includes highest, lowest, average (one decimal) and count.
- All seven bonus tasks: paginated history, Recharts line charts, Docker Compose, React Testing Library tests, optional Redis report cache, BullMQ daily reminder worker, and assigned-patient read-only doctor reports.

## 1. Quick start (Docker)

Requirements: Node.js 22+ if you want to run locally, Git, and Docker Desktop/Compose for this option.

On Windows PowerShell, from the repository root:

```powershell
Copy-Item .env.example .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

On macOS/Linux use `cp .env.example .env` instead. Copy the random output into `JWT_SECRET` in `.env`. Do not use the example placeholder. The default database credentials are **local development only**. Compose uses internal DB/Redis hostnames and starts all four services.

```bash
docker compose up --build -d
docker compose exec app npm run db:seed
docker compose logs -f app worker
```

Open **http://localhost:4000**. The API is served from the same origin and the database schema is initialized at startup.

Stop: `docker compose down`. Volumes keep your readings. `docker compose down -v` deletes all the demo database and Redis data, so use it only when you intentionally want a fresh local environment.

## 2. Local development without running the app in Docker

Start PostgreSQL 16+ and (optional) Redis 7+ locally. Docker can start only the infrastructure:

```bash
docker compose up -d db redis
```

Alternatively in PostgreSQL's SQL shell as an admin, create an application role and database:

```sql
CREATE ROLE sweety WITH LOGIN PASSWORD 'sweety_dev';
CREATE DATABASE sweety OWNER sweety;
CREATE DATABASE sweety_test OWNER sweety;
```

Adjust `DATABASE_URL` in the root `.env` to match your PostgreSQL configuration. Use a URL-safe password or percent-encode it in the URL. If you do not have Redis, leave `REDIS_URL=` blank; all required features still work.

```bash
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

Frontend: **http://localhost:5173**. API: **http://localhost:4000/api**. The Vite dev server proxies /api to Express. You can run the two separately with:

```bash
npm run dev -w server
npm run dev -w client
```

For a production-like local run:

```bash
npm run build
npm start
```

This serves the built React frontend from Express on port 4000. To run the optional Redis/BullMQ reminder worker with a running Redis instance:

```bash
npm run worker
```

## 3. Demo accounts

Seed data uses fake people and generated measurements across recent dates (including the previous month). Running the seed again is idempotent for readings, and resets only the two reserved demo accounts' name, role and password. **Never seed a real patient or publicly deployed database.**

| Account | Email | Password |
|---|---|---|
| Patient | patient@sweety.example | SweetyDemo123! |
| Doctor | doctor@sweety.example | SweetyDemo123! |

The doctor can view only the seeded assigned patient's reports. Public registration always creates a patient, even if a request contains a role field. To assign an existing doctor to another existing patient, a trusted database operator may run:

```bash
node server/scripts/assign-doctor.js doctor@sweety.example another-patient@example.test
```

Doctors are provisioned by trusted database operators (the demo doctor is created by the seed). Doctors cannot modify readings.

## 4. API reference

All API routes start with `/api`. Authenticated requests use the `sweety_session` cookie, issued on registration/login. Mutations require `X-Sweety-Request: 1`; POST/PUT requests send JSON. The frontend automatically manages this header and the browser manages cookies. No cross-origin API access is enabled.

| Method | Path | Access / purpose |
|---|---|---|
| GET | /health | Database health |
| POST | /auth/register | Name, email, password; creates patient |
| POST | /auth/login | Email, password; issues session |
| GET | /auth/me | Current user and application date |
| POST | /auth/logout | Clears cookie; JSON body {} |
| GET | /readings?page=1&limit=20&date=2026-10-15 | Patient's paginated readings; date optional |
| POST | /readings | Create reading |
| PUT | /readings/:id | Replace reading's date, slot, value |
| DELETE | /readings/:id | Delete owned reading |
| GET | /reports/daily?date=2026-10-15 | Patient's daily report |
| GET | /reports/month-to-date?date=2026-10-15 | Month start through selected date |
| GET | /reports/monthly?date=2026-10-15 | Entire previous month |
| GET | /doctor/patients | Doctor's assigned patients |
| GET | /doctor/patients/:id/reports/:type?date=2026-10-15 | Assigned patient's report |

All report dates are optional (default today). Supported types: `daily`, `month-to-date`, `monthly`.

Reading creation/update payload:

```json
{
  "date": "2026-10-15",
  "slot": "after_lunch",
  "value": 135
}
```

Slots: `morning`, `after_breakfast`, `after_lunch`, `after_dinner`. Date format is YYYY-MM-DD. Value is a JSON whole number (not a string). Report example for a single reading:

```json
{
  "type": "daily",
  "start": "2026-10-15",
  "end": "2026-10-15",
  "summary": {"highest": 135, "lowest": 135, "average": 135, "count": 1},
  "readings": [{"id": "reading-uuid", "date": "2026-10-15", "slot": "after_lunch", "value": 135}]
}
```

The API average is numeric; the UI renders 135.0. Empty report: null highest/lowest/average, count 0, empty readings.

Errors are JSON: `{"message":"...","field":"value"}` (field is optional). 400 validation, 401 missing/invalid session, 403 forbidden, 404 not found/unowned, 409 duplicate/conflict, 429 rate limit. In Postman, enable cookie jar and add the mutation header; use the imported collection in `docs/Sweety.postman_collection.json` or enter calls manually.

## 5. Tests

```bash
npm test
npm run build
```

- 8 backend unit tests (Node's built-in test runner): valid values, invalid types, dates, report periods, timezone, pagination and password byte limit.
- 7 frontend tests (Vitest + React Testing Library): required, range, integer, future date, numeric submission, edit state and API errors.

For actual PostgreSQL integration tests, use a dedicated database and set `TEST_DATABASE_URL` in `.env`. With Docker db already running, create the test database:

```bash
docker compose exec db createdb -U sweety sweety_test
```

Set `TEST_DATABASE_URL=postgresql://sweety:sweety_dev@localhost:5432/sweety_test` in your local .env, then:

```bash
npm run test:integration
```

Tests create and drop a random isolated schema inside that database. They cover bcrypt, cookie auth, ownership isolation, CSRF header, concurrent creates, all four slots, report periods/rounding/empty states, pagination, deletion, cache invalidation and doctor restrictions.

For an actual Redis cache test, set `TEST_REDIS_URL=redis://localhost:6379` and run `npm run test:redis`. The DB and Redis tests explicitly skip if their test connection variables are unset. GitHub Actions runs them with PostgreSQL and Redis services on every push/PR.

## 6. Architecture and data model

```text
React / Vite   ->   Express API   ->   PostgreSQL
                          |           (users, readings,
                          |            doctor_patients)
                          +--------> Redis (optional report cache)
                                     |
                          BullMQ reminder worker -> PostgreSQL
```

- `users`: UUID, normalized unique email, bcrypt hash, patient/doctor role, report version.
- `readings`: UUID, patient FK, date, one of four slots, integer value, timestamps. Unique (user_id, reading_date, slot) plus slot CHECK means 4/day maximum, even with simultaneous requests. Patient mutations serialize per user within a transaction.
- `doctor_patients`: unique doctor + patient assignments.
- The report uses one bounded date-range query (at most 124 measurements in a month). The date-range query and history use the unique index. Each create/update/delete and report version increment occurs in one transaction.
- Redis hashes store reports by patient ID and DB report version, field keyed by report type and date, with a five-minute TTL. Mutation unlinks the prior version after commit. The version prevents stale in-flight cache writes from being used even if Redis invalidation fails. Redis is optional and database results are returned when cache is unavailable.
- BullMQ has a named daily schedule at 21:00 in APP_TIME_ZONE and logs the number of patients with fewer than 4 readings on the execution date; it retries failed jobs. No real emails, texts, patient identifiers or glucose values are logged.

## 7. Project structure

```text
Sweety/
├── client/
│   ├── src/              React pages, API client, report chart, form, styling
│   ├── test/             React Testing Library tests
│   └── vite.config.js
├── server/
│   ├── db/               PostgreSQL migration
│   ├── scripts/          Migration, seed and assignment scripts
│   ├── src/              Express app, auth, domain, cache, worker and DB
│   └── test/             Unit, PostgreSQL and Redis tests
├── docs/                 Actual browser screenshots, Postman collection
├── .github/workflows/    CI checks
├── .env.example
├── docker-compose.yml
├── Dockerfile
├── package-lock.json
└── README.md
```

## 8. Screenshots

Screenshots of the running app with synthetic seed data, captured in a browser:

| Screen | File |
|---|---|
| Login | [01-login.png](docs/screenshots/01-login.png) |
| Patient dashboard | [02-dashboard.png](docs/screenshots/02-dashboard.png) |
| Add reading | [03-add-reading.png](docs/screenshots/03-add-reading.png) |
| Previous month chart | [04-monthly-report.png](docs/screenshots/04-monthly-report.png) |
| Doctor dashboard | [05-doctor.png](docs/screenshots/05-doctor.png) |
| Mobile / empty state | [06-mobile-empty.png](docs/screenshots/06-mobile-empty.png) |

## 9. Notes

### Assumptions

- All dates use one configurable application timezone, default Asia/Kolkata; no time-of-day or timezone conversion is stored with an individual reading. Reload after midnight to refresh the browser's today value.
- Previous month means the entire calendar month before the selected date, not the last 30 days. No readings are inferred for missing slots or dates.
- For a fifth create attempt, the maximum-four error takes precedence; duplicates before all four slots are used receive the slot-specific message.
- Readings are descriptive records. The assignment's 40–600 validation range is an input constraint, not a medical target or recommendation.
- For simplicity the demo uses one Express process, a JWT with an 8-hour expiration, and no public doctor registration or patient assignment UI.

### Security and improvements with more time

- Bcrypt (12 rounds), typed validation, parameterized queries, authenticated patient-scoped DB filters, secure-by-configuration HttpOnly/SameSite cookies, CSRF custom header, Helmet and auth rate limiting. The app intentionally avoids storing tokens in localStorage.
- Before real deployment: HTTPS and COOKIE_SECURE=true, strong secret rotation, server-side session revocation (logout currently clears the cookie), password reset, verified emails, MFA, audit trail, explicit patient consent for assignments, centralized rate limiting, encrypted DB/storage and backup policies, data retention/deletion procedures, compliance and risk review, and additional browser/load tests.
- Add user-specific timezone, an automated midnight refresh, accessibility audit, robust migration versioning and operational monitoring. Docker uses development-only service credentials and local ports.
- Docker Compose and CI files are supplied; Docker itself was not available in the verification environment. See [verification notes](docs/VERIFICATION.md) for what was actually run.

## 10. GitHub submission

The source includes a local Git repository with logical commits. After reviewing and testing it, create an empty **public** repository named `Sweety` under your GitHub account (do not initialize with README or .gitignore). In this project folder:

```bash
git log --oneline
git remote add origin https://github.com/YOUR_USERNAME/Sweety.git
git push -u origin main
```

If using GitHub CLI, first authenticate with `gh auth login` and then run `gh repo create Sweety --public --source=. --remote=origin --push`. Do not run both approaches. Do not commit .env, demo database files or real health information. The published repository URL is the required submission link; the screenshots are included in the repository.

For consistent source formatting, use `npm run format:check` or `npm run format`.
