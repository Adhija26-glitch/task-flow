# TaskFlow

TaskFlow is a role-aware MERN bug tracker for managing projects, reporting issues, assigning developers, tracking status, and discussing fixes.

## Features

- Register and log in with JWT authentication; the client persists the token and checks the current user after refresh.
- Admins create projects and assign bugs. Reporters and developers can access projects they belong to.
- Project members report bugs with a priority; the assigned developer (or an admin) changes bug status.
- Search bugs by title or description and filter by project, status, priority, or assignee.
- Project members read and post comments on bugs.
- Dashboard counts reflect accessible projects and their bugs.

## Tech stack

- **Client:** React 19, React Router, Vite
- **Server:** Node.js, Express 5, CommonJS, express-validator
- **Database:** MongoDB with Mongoose 9
- **Authentication:** JWT and bcryptjs
- **Tests:** Jest and Supertest

## Setup

Requirements: Node.js and access to a MongoDB database.

1. Install dependencies in both app folders:

   ```sh
   cd server
   npm install
   cd ../client
   npm install
   ```

2. Create `server/.env` using `server/.env.example` as a variable-name template. Set the values for your own environment; do not commit `.env` files.

   ```dotenv
   PORT=5001
   MONGO_URI=<your MongoDB connection string>
   MONGO_URI_TEST=<a separate MongoDB database for Jest tests>
   JWT_SECRET=<a long random secret>
   JWT_EXPIRES_IN=7d
   CLIENT_URL=http://localhost:5173
   ```

   `MONGO_URI_TEST` must be a separate database URI from `MONGO_URI`. The test suite refuses to start if it is missing or exactly equal to `MONGO_URI`.

3. Optionally create `client/.env` and set `VITE_API_URL=http://localhost:5001/api` (this is the default).

4. Seed the configured `MONGO_URI` database, then start the server and client in separate terminals:

   ```sh
   cd server
   npm run seed
   npm run dev
   ```

   ```sh
   cd client
   npm run dev
   ```

   **Warning:** `npm run seed` clears all User, Project, Bug, and Comment records in the database referenced by `MONGO_URI` before creating the demo data. Never point it at a database whose data must be preserved.

## Seeded demo logins

All seeded users use the demo password `Password123!`.

| Role | Email |
| --- | --- |
| Admin | `admin@taskflow.local` |
| Reporter | `reporter@taskflow.local` |
| Developer | `developer@taskflow.local` |

These are local assessment accounts, not production credentials.

## API routes

All routes are prefixed with `/api`. Routes marked **Auth** require `Authorization: Bearer <JWT>`.

| Method | Path | Access / purpose |
| --- | --- | --- |
| GET | `/health` | Public health check |
| POST | `/auth/register` | Public; creates a reporter or developer |
| POST | `/auth/login` | Public; returns a JWT and public user |
| GET | `/auth/me` | Auth; returns the current public user |
| GET | `/dashboard/summary` | Auth; counts accessible projects and bugs |
| GET, POST | `/projects` | Auth list; admin creates |
| GET, PUT, DELETE | `/projects/:id` | Auth; members read, owner/admin update or delete |
| GET, POST | `/bugs` | Auth; list with optional `project`, `status`, `priority`, `assignee`, and `search` filters; create a bug in an accessible project |
| GET, PUT, DELETE | `/bugs/:id` | Auth; read, update under role/assignment rules, or delete as admin, project owner, or reporter |
| GET, POST | `/bugs/:bugId/comments` | Auth project members; list or create a comment |
| DELETE | `/comments/:id` | Auth; comment author or admin |

Bug status values are `open`, `in-progress`, `resolved`, and `closed`; priorities are `low`, `medium`, `high`, and `critical`. Only an assigned developer or admin can change status, and only admins can assign bugs. Search terms are escaped before being used as regular expressions.

## Tests and checks

Run the API integration suite with a separately configured `MONGO_URI_TEST`:

```sh
cd server
npm test
```

The client checks are `npm run lint` and `npm run build` from `client/`. `node server/tests/api-smoke.js` checks the seeded API at `http://localhost:5001/api` and removes the comment it creates.

## Project structure

```text
client/
  src/api/             API client and token storage
  src/context/         Authentication context
  src/pages/           Login, registration, dashboard, projects, bugs
server/
  src/app.js           Express app and route mounting
  src/config/          MongoDB connection
  src/controllers/     Auth, project, bug, comment, dashboard handlers
  src/middleware/      Auth, role checks, validation, error handling
  src/models/          Mongoose User, Project, Bug, Comment models
  src/routes/          API route definitions
  src/seed.js          Development/demo data reset and seed
  tests/               Jest/Supertest integration and live smoke tests
docs/
  BUGS.md              Assessment bug notes
  code0-log.md         Code-Zero work log
```

## Submission media

- Screenshots: `[Add screenshots here]`
- 2-minute demo video: `[Add video link here]`
