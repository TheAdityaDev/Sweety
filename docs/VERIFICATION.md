# Verification

The following checks were executed in the project verification workspace on 26 December 2026, using synthetic data only.

| Check | Result |
|---|---|
| Node.js unit tests | 8/8 passed |
| React Testing Library form tests | 7/7 passed |
| PostgreSQL integration suite | 5 scenario groups passed (6 Node test-runner results including the parent test) |
| Real Redis cache integration test | 1/1 passed |
| BullMQ runtime smoke test | Daily schedule registered; manually queued job completed and returned the expected count of 1 demo patient |
| Vite production build | Passed |
| Browser end-to-end smoke | Passed with no uncaught page errors |

The application was verified on Node.js v24.24.0, with an embedded PostgreSQL 19.0 binary and Redis 7.4.2, running as real independent server processes. The supplied Docker Compose targets PostgreSQL 16 and Redis 7; Docker was not installed in the verification workspace, so Compose itself was not booted. GitHub Actions is supplied but has not run on GitHub yet.

The browser exercised the built React application served by Express against the actual PostgreSQL database, and was repeated with Redis enabled. It covered:

1. Login as the demo patient, with three readings.
2. Add the fourth reading, edit it, and delete it.
3. View the previous calendar month's chart.
4. Navigate history pagination.
5. Logout and log in as the assigned-patient doctor; verify there are no add controls.
6. Register a new patient; verify the friendly empty state and resize to a mobile viewport.

The screenshots under `docs/screenshots` were captured from these running screens, not mockups. They contain fake names and generated glucose data. No real credentials or measurements are included.

The database suite exercises authorization, unique slot enforcement during concurrent requests, the maximum-four error, edit conflicts, patient isolation, all report date boundaries, rounded statistics, cache version invalidation, deletion and doctor scope. The Redis test uses a unique test key and removes it after completion.

The local Git history is preserved in the submission archive. No GitHub authentication was available, so the project was not pushed to a public repository; follow the README's publishing instructions.
