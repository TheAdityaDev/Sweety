# Sweety

A small glucose journal for patients, built for a fresher full-stack assignment. Record up to four blood glucose measurements per day and view daily, month-to-date and previous-calendar-month reports.

![Patient dashboard](docs/screenshots/02-dashboard.png)

## Stack

- **Server:** Node.js 22+, Express 5, PostgreSQL (pg), Zod, bcrypt and JWT.
- **Client:** React, Vite, React Hook Form + Zod, TanStack Query, Bootstrap and Recharts.
- **Optional:** Redis cache, BullMQ reminders and a read-only doctor role.
- **Testing:** Node test runner, Supertest, Vitest and React Testing Library.

## Run the app

### 1. Environment

From the project root, copy the example file. On Windows PowerShell:

```powershell
Copy-Item .env.example .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

On Linux/macOS, use `cp .env.example .env`. Paste the generated secret into `JWT_SECRET` in .env. Never commit this file.

### 2. Docker (easiest)

```bash
docker compose up --build -d
docker compose exec app npm run db:seed
```

Visit **http://localhost:4000**. Stop using `docker compose down`.

### 3. Local development

Start PostgreSQL and Redis (optional):

```bash
docker compose up -d db redis
```

If using an existing PostgreSQL instance, create the development database and configure `DATABASE_URL` in .env. For example, as a PostgreSQL administrator:

```sql
CREATE ROLE sweety WITH LOGIN PASSWORD 'sweety_dev';
CREATE DATABASE sweety OWNER sweety;
CREATE DATABASE sweety_test OWNER sweety;
```

Then:

```bash
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

React runs on **http://localhost:5173**, Express on **http://localhost:4000**. The Vite proxy sends API calls to Express. Leave `REDIS_URL=` blank if you do not have Redis.

Production-like local build: `npm run build && npm start`. Optional reminder worker: `npm run worker` (Redis required).

## Demo users

| Role | Email | Password |
|---|---|---|
| Patient | patient@sweety.example | SweetyDemo123! |
| Doctor | doctor@sweety.example | SweetyDemo123! |

The seed creates fake accounts/readings and assigns the patient to the doctor. **Use the seed only in local demo databases.** It resets demo account passwords but does not overwrite existing readings.

A trusted operator can assign an existing patient to an existing doctor:

```bash
node server/scripts/assign-doctor.js doctor@sweety.example patient@sweety.example
```

## Folder structure

```text
server/
├── db/                SQL migration and constraints
├── scripts/           Seed, migrate and doctor assignment
├── src/
│   ├── config/        Environment, PostgreSQL, Redis
│   ├── constants/     Time slots and shared SQL fields
│   ├── controllers/   Request/response handlers
│   ├── middlewares/   Authentication, roles, validation, errors
│   ├── routes/        Express route definitions
│   ├── services/      SQL queries and business logic
│   ├── validations/   Zod request schemas
│   ├── utils/         Date helpers, JWT/cookie helpers, HTTP errors
│   ├── jobs/          BullMQ reminder worker
│   ├── app.js         Express middleware and route setup
│   └── index.js       Server startup
└── test/              Unit, PostgreSQL and Redis tests

client/
├── src/
│   ├── api/           HTTP calls by feature
│   ├── components/    Common, reading and report UI
│   ├── constants/     Labels and slot metadata
│   ├── hooks/         TanStack Query hooks
│   ├── pages/         Login/signup, patient and doctor pages
│   ├── schemas/       Zod form schemas
│   ├── styles/        Minimal custom CSS (Bootstrap handles layout)
│   ├── utils/         Date formatting
│   ├── App.jsx        Session and role-based page selection
│   └── main.jsx       React entry point
└── test/              Form tests
```

**Request flow:** Route → authentication/role middleware → Zod validation → controller → service → PostgreSQL.

For example, POST /api/readings is defined in `reading.routes.js`. The route validates the body with `reading.schema.js`, the controller calls `createReading`, and the service inserts the reading using a parameterized SQL query. The controller only handles HTTP; the service handles database/business logic.

## API

All paths below are prefixed by `/api`. Authentication uses an HttpOnly session cookie. Mutating requests require the header `X-Sweety-Request: 1` and JSON content type for POST/PUT. Vite proxies requests on the same origin.

| Method | Endpoint |
|---|---|
| GET | /health |
| POST | /auth/register |
| POST | /auth/login |
| GET | /auth/me |
| POST | /auth/logout |
| GET | /readings?page=1&limit=20 |
| POST | /readings |
| PUT | /readings/:id |
| DELETE | /readings/:id |
| GET | /reports/daily?date=2026-10-15 |
| GET | /reports/month-to-date?date=2026-10-15 |
| GET | /reports/monthly?date=2026-10-15 |
| GET | /doctor/patients |
| GET | /doctor/patients/:id/reports/:type?date=2026-10-15 |

Reading body:

```json
{
  "date": "2026-10-15",
  "slot": "after_lunch",
  "value": 135
}
```

Allowed slots: morning, after_breakfast, after_lunch, after_dinner.

The reports use the selected date, first day of the current month through the selected date, or the full previous calendar month. They return highest, lowest, average (rounded to one decimal), count and readings. An empty report has null statistics and count zero. The UI renders one decimal for averages.

Import `docs/Sweety.postman_collection.json` into Postman. Keep the cookie jar enabled and set the collection's date/ID variables as needed.

## Testing

```bash
npm test
npm run build
npm run format:check
```

For PostgreSQL integration tests, set `TEST_DATABASE_URL` in .env to a dedicated test DB (e.g. sweety_test). Tests create and drop an isolated schema. For Redis tests, set `TEST_REDIS_URL` to a test Redis service.

```bash
npm run test:integration
npm run test:redis
```

Tests cover value rules, dates, pagination, form errors, passwords, concurrent creates, patient ownership, reports, editing/deleting and doctor permissions. CI runs the test commands against service containers.

## Implementation notes

- The server is the source of truth; Zod validates requests on the server, and React Hook Form + Zod validates input in the browser for immediate feedback.
- PostgreSQL's four allowed slots plus `UNIQUE(user_id, reading_date, slot)` guarantee at most four readings per day, including concurrent writes.
- All patient queries are scoped to the authenticated patient. Doctor access checks the assignment table. Public signup can only create patients.
- The optional Redis cache uses a five-minute TTL and a DB-backed report version; successful reading changes invalidate the prior version. The database remains authoritative if Redis is unavailable.
- The optional BullMQ worker runs at 21:00 in the configured timezone and logs the number of patient accounts with fewer than four readings. No glucose values or patient identifiers are logged.

## Notes and assumptions

- Dates use the configured timezone (default Asia/Kolkata). Reload after midnight to update today's date.
- The assignment's 40–600 mg/dl range is a validation rule, not a recommended glucose range.
- A fifth create gives the max-four error, while earlier duplicate-slot attempts give the slot-specific error.
- No ORM, microservices or custom frontend state manager is needed for this small app. Zod, TanStack Query, React Hook Form and Bootstrap replace most hand-written validation, fetch-state and styling code.
- Deployment improvements: HTTPS, secure cookies, session revocation, email verification/password reset, patient consent, audit trail, backups and a proper health-data security/compliance review. This is a demo, not a medical device; do not use real health records.

## Screenshots and submission

See `docs/screenshots/` for the login, patient dashboard, form, monthly chart, doctor view and mobile view. The project includes the Git history, seed, Postman collection, CI and verification notes.

Create an empty public repository on GitHub, then:

```bash
git remote add origin https://github.com/YOUR_USERNAME/Sweety.git
git push -u origin main
```

Use your published repository URL for submission. GitHub publishing must be done from an authenticated account.
