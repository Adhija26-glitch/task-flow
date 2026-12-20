# Code-Zero work log

## 2026-12-20 — Submission readiness

- **Plan review:** Compared the server models, routes, controllers, seed flow, auth middleware, and client Dashboard/Projects/Bugs pages. Kept the work limited to confirmed role and API-contract mismatches plus requested tests and documentation.
- **Diagnosis:** Found a duplicate client seed script with invalid uppercase roles and missing project owners; frontend/backend mismatches for dashboard counts, status updates, status spelling, and comment fields; missing admin-only project creation and assignment checks; and an owner-null crash risk in comment access.
- **Seed rewrite:** Removed `client/src/seed.js` and rewrote `server/src/seed.js` to clear comments, bugs, projects, and users in order, then create lowercase-enum demo users, owner/member projects, assigned bugs, and collection counts.
- **Comment 500 fix:** Guarded project owner access before comparing ownership, retaining membership-based authorization for ownerless legacy records.
- **Test suite:** Added Jest/Supertest tests with a separate-database guard and seven API cases for authentication, project permissions, bug reporting, assignment-based status changes, filtering, comments, and ownerless-project comments. `npm test` passed: 1 suite, 7 tests.
- **Live API smoke check:** The check passed against the seeded localhost API for login, dashboard, projects, bugs, status filtering, and comments; the smoke-created comment was deleted afterward.
- **Client verification:** `npm run lint` passed with existing React hook/Fast Refresh warnings; `npm run build` passed.