Sweety – Blood Glucose Tracking App

Sweety is a simple blood glucose tracking application designed to help patients keep track of their daily sugar levels. Patients can add, update and delete their glucose readings, while also viewing reports to understand their readings over time.

The application allows patients to record up to four readings per day and provides three types of reports: daily, month-to-date and previous month.

It also includes a doctor login, where doctors can view reports of their assigned patients.

![Patient Dashboard](docs/screenshots/02-dashboard.png)

Tech Stack

The project is built using the following technologies:

Backend

Node.js 22+
Express 5
PostgreSQL
Zod for request validation
bcrypt for password hashing
JWT for authentication

Frontend

React
Vite
React Hook Form
Zod
TanStack Query
Bootstrap
Recharts for charts and reports

Optional Features

Redis for report caching
BullMQ for reminder jobs
Read-only doctor access

Testing

Node.js Test Runner
Supertest
Vitest
React Testing Library
Getting Started

Follow these steps to run the project on your local machine.

1. Clone the repository
bash
git clone <your-repository-url>
cd Sweety

2. Set up environment variables

Create your .env file from the example file available in the project.

For Windows PowerShell:

powershell
Copy-Item docs/env.example .env


For Linux or macOS:

bash
cp docs/env.example .env


Generate a secure JWT secret:

bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"


Copy the generated value and add it to your .env file as JWT_SECRET.

Make sure you never push your .env file to GitHub.

3. Run using Docker

Docker is the easiest way to start the application because it handles the required services.

bash
docker compose up --build -d


After the containers are running, execute the seed command:

bash
docker compose exec app npm run db:seed


Open the application in your browser:

http://localhost:4000

To stop the application:

bash
docker compose down

4. Run locally without Docker

If you prefer running the application locally, make sure PostgreSQL is installed and running.

You can start PostgreSQL and Redis using Docker:

bash
docker compose up -d db redis


If you are using an existing PostgreSQL installation, create the development databases:

sql
CREATE ROLE sweety WITH LOGIN PASSWORD 'sweety_dev';
CREATE DATABASE sweety OWNER sweety;
CREATE DATABASE sweety_test OWNER sweety;


Configure your database connection in .env using DATABASE_URL.

Install the dependencies:

bash
npm ci


Run database migrations:

bash
npm run db:migrate


Insert the demo data:

bash
npm run db:seed


Start the application:

bash
npm run dev


The frontend will be available at:

React: http://localhost:5173
Express API: http://localhost:4000

Vite automatically forwards API requests to the Express server.

Redis is optional. If you are not using it, leave REDIS_URL empty in your environment file.

For a production-style local run, use:

bash
npm run build
npm start


To start the optional reminder worker:

bash
npm run worker


Redis is required for the worker.

Demo Login Credentials

The project includes sample accounts so you can explore both patient and doctor functionality without creating new accounts.

Account	Email	Password
Patient	patient@sweety.example	SweetyDemo123!
Doctor	doctor@sweety.example	SweetyDemo123!

The seed script creates demo users, sample glucose readings and a doctor-patient assignment.

Important: Run the seed script only in a local demo database. It resets demo account passwords but does not overwrite existing readings.

If you need to assign an existing patient to an existing doctor, run:

bash
node server/scripts/assign-doctor.js doctor@sweety.example patient@sweety.example

Project Structure

The project is divided into two main folders: server and client.

text
Sweety/
│
├── server/
│   ├── db/                 # Database migrations and constraints
│   ├── scripts/            # Seed, migration and assignment scripts
│   ├── src/
│   │   ├── config/         # Environment and database setup
│   │   ├── constants/      # Shared constants
│   │   ├── controllers/    # API request handlers
│   │   ├── middlewares/    # Authentication and validation
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic and SQL queries
│   │   ├── validations/    # Zod validation schemas
│   │   ├── utils/          # Helper functions
│   │   ├── jobs/           # Background reminder worker
│   │   ├── app.js
│   │   └── index.js
│   └── test/               # Backend tests
│
├── client/
│   └── src/
│       ├── api/            # API functions
│       ├── components/     # Reusable UI components
│       ├── constants/      # Frontend constants
│       ├── hooks/          # TanStack Query hooks
│       ├── pages/          # Application pages
│       ├── schemas/        # Form validation schemas
│       ├── styles/         # Custom CSS
│       ├── utils/          # Helper functions
│       ├── App.jsx
│       └── main.jsx
│   └── test/               # Frontend tests
│
└── docs/
    └── screenshots/        # Application screenshots

How the backend works

I have kept the backend structure simple and separated the responsibilities of each layer.

Whenever a request comes from the frontend, it follows this flow:

text
Frontend Request
      |
      v
     Route
      |
      v
Authentication / Role Check
      |
      v
   Validation
      |
      v
  Controller
      |
      v
   Service
      |
      v
  PostgreSQL


For example, when a patient adds a new glucose reading, the request first reaches reading.routes.js.

The request body is validated using the Zod schema defined in reading.schema.js. After validation, the controller calls the createReading service, which handles the database operation.

This separation makes the code easier to understand, test and maintain.

Main Features
1. Patient Account
Register and log in securely.
Add daily glucose readings.
Edit existing readings.
Delete readings when needed.
View previous readings with pagination.
View daily and monthly reports.
2. Glucose Reading Management

Patients can add a maximum of four readings per day.

The available time slots are:

Morning
After breakfast
After lunch
After dinner

Each reading contains:

Date
Time slot
Glucose value (mg/dL)

The application does not allow duplicate readings for the same time slot on the same day.

3. Reports and Charts

Sweety provides three different report views:

Daily Report

Displays readings recorded on the selected date.

Month-to-Date Report

Displays readings from the first day of the selected month up to the selected date.

Previous Month Report

Displays readings from the complete previous calendar month.

Each report includes:

Highest glucose reading
Lowest glucose reading
Average glucose reading
Total number of readings
Individual readings

The average is rounded to one decimal place.

If there are no readings for the selected period, the report returns a count of zero and null statistical values.

4. Doctor Dashboard

The application also supports a doctor account.

Doctors can view their assigned patients and access their reports.

Doctor accounts have read-only access to patient information. They cannot add, edit or delete patient readings.

Public registration is restricted to patient accounts.

API Endpoints

All API routes are prefixed with /api.

Authentication is handled using an HttpOnly session cookie.

For requests that modify data, the application expects the X-Sweety-Request: 1 header. POST and PUT requests must also use JSON content type.

Method	Endpoint	Description
GET	/health	Check server status
POST	/auth/register	Register a patient
POST	/auth/login	Log in
GET	/auth/me	Get current user
POST	/auth/logout	Log out
GET	/readings	Get patient readings
POST	/readings	Add a reading
PUT	/readings/:id	Update a reading
DELETE	/readings/:id	Delete a reading
GET	/reports/daily	Get daily report
GET	/reports/month-to-date	Get current month report
GET	/reports/monthly	Get previous month report
GET	/doctor/patients	Get assigned patients
GET	/doctor/patients/:id/reports/:type	View patient report
Example: Add a Glucose Reading

POST /api/readings

Request body:

json
{
  "date": "2026-10-15",
  "slot": "after_lunch",
  "value": 135
}


The allowed slots are:

text
morning
after_breakfast
after_lunch
after_dinner


The server validates the request before saving it to PostgreSQL.

Postman Collection

A Postman collection is included in:

text
docs/Sweety.postman_collection.json


Import the file into Postman to test the available API endpoints.

Keep the cookie jar enabled when testing authenticated routes. Update the date and ID variables when required.

Database and Security

PostgreSQL is used to store user accounts, readings and doctor-patient assignments.

A few important checks are handled at the database level rather than relying only on frontend validation.

A patient can have a maximum of four readings per day.
A unique constraint on user_id, reading_date and slot prevents duplicate time slots.
Patient queries are restricted to the currently authenticated patient.
Doctors can only access patients assigned to them.
Passwords are hashed using bcrypt.
SQL queries use parameters to avoid SQL injection.
JWT authentication is managed through an HttpOnly session cookie.

The four-slot restriction is also enforced by database constraints, so concurrent requests cannot bypass it.

Optional Features

Some additional features are available but are not required to run the main application.

Redis Caching

Redis can be used to cache report responses for five minutes.

The application also maintains a database-backed report version. When a patient adds, updates or deletes a reading, the previous cached report becomes invalid.

PostgreSQL remains the main source of data. If Redis is unavailable, the application can continue using the database.

Background Reminders

BullMQ is used for the optional background reminder worker.

The worker runs at 21:00 in the configured timezone and checks how many patients have recorded fewer than four readings for the day.

It only logs the number of affected accounts. It does not log glucose values or patient identifiers.

Running Tests

The project includes tests for both backend and frontend functionality.

Run the complete test suite:

bash
npm test


Create a production build:

bash
npm run build


Check code formatting:

bash
npm run format:check

Integration Tests

For PostgreSQL integration tests, configure TEST_DATABASE_URL in .env with a separate test database.

The tests create and remove an isolated schema, so make sure you use a dedicated test database.

Run:

bash
npm run test:integration


For Redis-related tests, configure TEST_REDIS_URL and run:

bash
npm run test:redis

Test Coverage

The tests cover important application scenarios, including:

Reading value validation
Date validation
Pagination
Form validation errors
Password hashing
Concurrent reading creation
Patient data ownership
Daily and monthly reports
Editing and deleting readings
Doctor access permissions

The project also includes CI workflows that run tests using service containers.

Important Notes
The default application timezone is Asia/Kolkata.
Dates are processed using the configured timezone.
Reload the application after midnight to update today's date.
The allowed glucose input range is 40–600 mg/dL. This is an assignment validation rule, not a recommended medical range.
Each patient can record up to four readings per day.
Duplicate time-slot entries are not allowed.
The doctor role is read-only.
Redis and the reminder worker are optional.

Disclaimer: Sweety is a demonstration project developed for learning and assignment purposes. It is not a medical device and should not be used to store real patient health information.

Screenshots

The docs/screenshots/ folder contains screenshots of the main application pages.

These include:

Login and registration
Patient dashboard
Add reading form
Monthly reports and charts
Doctor dashboard
Mobile responsive view
Future Improvements

There are a few things that could be added to make the application more suitable for real-world usage:

Email verification
Forgot password and password reset
Better session management and revocation
Patient consent management
Activity and audit logs
Automated database backups
HTTPS and secure production cookies
A proper health-data security and compliance review
GitHub Setup

To upload the project to your own GitHub repository, first create an empty public repository named Sweety.

Then connect your local project:

bash
git remote add origin https://github.com/YOUR_USERNAME/Sweety.git


Push the code:

bash
git push -u origin main


Replace YOUR_USERNAME with your GitHub username.

Once the push is complete, you can use your GitHub repository URL for assignment submission.

Final Note

I built Sweety with the goal of keeping the application simple, easy to maintain and easy to understand.

The project follows a clear separation between frontend, backend and database responsibilities. It also includes validation, authentication, role-based access, reporting and automated tests.

The main focus was to build a working full-stack application while following good development practices without adding unnecessary complexity.
