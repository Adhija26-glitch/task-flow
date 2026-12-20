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

AI Development Experience (Code0)

This project was built with the Code0 (CodeZero) VS Code extension as the required AI tool. I used it to review the architecture before coding, to plan and scaffold work, to fix specific bugs, and to generate the test suite. I treated every output as a draft: I read the diffs, ran the code and the tests myself, and rejected suggestions that were wrong. Full prompts and responses are in docs/code0-log.md and the exported transcript in docs/code0-transcripts/.

Setup and providers

Early work (plan review, frontend scaffolding): OpenRouter, Auto (free) models, Code-Zero agent. Worked for short prompts, but became unreliable on longer agent turns.
Final audit, tests and docs: GitHub Copilot as the provider, Auto mode with plan approval. Completed the whole plan, all checks ran and passed.

Problems I hit with OpenRouter, and what I did

The free OpenRouter models were the weakest part of the workflow. These are the failures I actually saw:

* Busy models were swapped automatically. Code0 reported that the chosen model was busy and silently moved the chat to a much smaller one (for example, from a large GLM model to a 1.7B model). The smaller model wrote weaker plans and made more mistakes.
* Requests were refused with HTTP 400. Three different errors appeared, all about malformed messages sent back to the provider: Assistant tool call function.arguments must be valid JSON, tool_calls[0].function.arguments must be a valid JSON object string, and messages[18].content must be a string or an array of content parts. Each one ended the agent turn without finishing the task.
* The chat and extension crashed several times. I reloaded the window and reinstalled the extension while recovering.
* Likely contributing factor: my free account showed a limit of 50 free requests per day, and agent turns that use tools consume several requests each. I could not confirm the exact cause of every failure.

I fixed the situation by switching Code0's provider to  Copilot. After the switch the agent completed multi-step tasks without these errors. 
Code0 features used

* Agent chat with repository tools: the agent searched and read files across server/ and client/ (about 60 tool calls in one planning turn) before proposing anything.
* Plan gate: before any command could run, Code0 required a written plan listing the exact commands, which I reviewed and approved in the Code0 panel. When an agent tried to run a command or write a plan file outside the repository without an approved plan, Code0 blocked it.
* Tasks panel: approved plans were broken into tasks (5 for the final run, 4 for the frontend), which I started with Run or Run all. Each task finished with evidence of what had been run.
* Auto mode: small changes are made directly after confirmation, and larger changes go through a plan that I approve once.
* Skills and memory: the agent listed its skills and used a feature-planning skill, and saved notes from the final session to its diary.
* Command allow-list: for the final run only these commands were permitted: npm test, npm run lint, npm run build, node server/tests/api-smoke.js, git diff --check, git status -s and git ls-files -- server/.env client/.env. Chained or other commands were refused, and the seed command was left out on purpose because it clears data.

Five tasks where I used Code0

1. Architecture and plan review

* Task: check the plan before writing code: data model, permissions, API contract and file structure.
* How I used Code0: a compressed review prompt listing the stack, models, permissions, routes and file tree. It asked for four short sections only and no code. (My first, longer prompt was cut off by the input limit, so I shortened it.)
* How it helped: it confirmed the order for cascading deletes (comments, then bugs, then the project), the need to escape regex characters in the search filter, and to return only a few fields from GET /api/users.
* What I verified and changed: I compared each point with my spec and rejected the rest. I rejected an extra creator field because Bug.reporter already records the creator and is set on the server. I rejected returning 400 for malformed ids because my contract uses 404. I rejected a single combined Routes.js and moving the error handler into server.js, because separate route files and an error handler registered in app.js are what the tests need. I rejected one giant commit per layer, and I rejected a made-up expect(...).toThrow(404) pattern and vague Express 5 and Jest claims.
* Outcome: the decisions went into docs/PLAN.md, and the plan kept separate route files and small commits.

2. Frontend scaffolding (Vite + React)

* Task: create the client foundation: API client, auth context, protected routes, login and register pages, app layout and the design tokens.
* How I used Code0: a prompt that named each file and the design direction (warm stone background, white cards, hairline borders, charcoal text, emerald accent, Inter or Plus Jakarta Sans with JetBrains Mono). Code0 wrote a plan, I approved it, and it started the tasks.
* How it helped: it inspected the server routes first, so the client used the real endpoints and token handling.
* What I verified and changed: the OpenRouter errors above interrupted this work, so I finished it with Copilot as the provider. I ran the app and found that some generated files contained a PowerShell Set-Content wrapper at the top, which broke Vite with a parse error (ProtectedRoute.jsx, main.jsx, AuthContext.jsx and api/client.js). I removed the wrapper by hand, scanned the repo for any other copies, and added "write files with your file tools, never with PowerShell" to later prompts.
* Outcome: client/src/api/client.js, context/AuthContext.jsx, components/ProtectedRoute.jsx, pages/Login.jsx, pages/Register.jsx, the app layout and index.css.

3. Audit, alignment and the comment 500 fix

* Task: the dashboard, projects and bugs pages showed no data after seeding, and adding a comment returned a 500 error.
* How I used Code0: I asked it to audit every model, controller and route against the client pages and make only the smallest fixes. This became the first task of the final plan.
* How it helped: it found that commentController.js (canAccessBug and deleteComment) crashed with a TypeError when a project had no owner, that role checks were case-sensitive, and that the seed data did not match the model enums. It also aligned the status, comment and assignment requests in the client with the API and removed a stray client/src/seed.js.
* What I verified and changed: I checked the stored documents in Atlas against the API responses. The first seed had written uppercase values such as OPEN and MEDIUM, and upsert skips enum validation, so nothing complained. The rewritten seed clears only the four TaskFlow collections, uses the exact enum values, sets owner and members on every project, and prints counts. After reseeding I logged out and cleared the stale token in localStorage.
* Outcome: fixes in commentController.js, the seed script and the client pages. The entries are in docs/BUGS.md.

4. Integration tests and a live smoke check

* Task: prove the authentication and role rules work.
* How I used Code0: I asked for a Jest and Supertest suite against server/src/app.js that throws immediately if MONGO_URI_TEST is missing or equal to MONGO_URI, and told it not to change application code just to make a test pass.
* How it helped: it wrote server/tests/api.test.js (7 tests) and server/tests/api-smoke.js, a script that checks the running API at http://localhost:5001/api for seeded login, dashboard, projects, bugs, status filtering and comments, and deletes whatever it creates.
* What I verified: npm test reported 7 of 7 tests passing against the isolated test database. The smoke check passed against the live API. The client build passed, and lint finished with four React warnings, which I list under known limitations.
* Outcome: server/tests/api.test.js and server/tests/api-smoke.js.

5. Documentation and the final safety check

* Task: make the documentation match the code, and make sure no secrets are committed.
* How I used Code0: the last two tasks of the approved plan asked it to update README.md, docs/BUGS.md and docs/code0-log.md from the implemented behaviour, then run git status -s, git diff --check and git ls-files -- server/.env client/.env.
* What I verified and changed: I compared the README against the real routes, scripts and environment variable names, and checked that git ls-files returned no .env files. The check also showed some untracked files (client/, package-lock.json, .code0/), which I reviewed before committing.
* Outcome: this README, docs/BUGS.md, docs/code0-log.md and a clean tracked-file check.

What went well and what did not

Worked well:

* Reading many files before planning, so changes matched the real code
* The plan gate and command allow-list, which kept changes scoped and safe
* The Tasks panel with evidence for each step
* Test and smoke-check generation once the provider was stable

Needed my attention:

* Free OpenRouter models failed on long agent turns and crashed the project i ahd to rework againg but the i used code0 to fix it and it fixed it .
* Generated files with a PowerShell wrapper had to be cleaned by hand( open router issue)
* Early suggestions in the plan review included incorrect and made-up claims
* The first seed data silently broke the UI until I checked the stored documents

Known limitations

* npm run seed clears the TaskFlow collections in the database named by MONGO_URI. Do not run it on data you want to keep.
* The automated tests cover the API, not the React components.
* Code0's free providers were unreliable for long agent turns, which is why the later work used GitHub Copilot as the provider.

Screenshots

1. login page  =   <img width="1917" height="917" alt="image" src="https://github.com/user-attachments/assets/2e2a4310-14f0-4f0e-9402-9416cea0d6e0" />
2. landing page/ dashboard = <img width="1916" height="913" alt="image" src="https://github.com/user-attachments/assets/7803cae8-f5af-4897-a6ce-51df95a62c5f" />
3. porject page = <img width="1917" height="912" alt="image" src="https://github.com/user-attachments/assets/f35478dd-7cfc-49f5-99d1-9cdc24c726cc" />
4. bugs page = <img width="1917" height="913" alt="image" src="https://github.com/user-attachments/assets/53d50d3f-cccf-4da8-8144-546a1fa1fac2" />
5. comments = <img width="1902" height="911" alt="image" src="https://github.com/user-attachments/assets/b7162b0e-c669-4e0c-bded-37bb51c30d8e" />
6. adding comment = <img width="1902" height="913" alt="image" src="https://github.com/user-attachments/assets/c56d57fa-5cac-45a1-ab10-4ba39417eafa" />
7. deleting comment = <img width="1900" height="908" alt="image" src="https://github.com/user-attachments/assets/566f9065-db60-49ce-a1bb-cef192c21594" />
8. dropdown filter options = <img width="1900" height="611" alt="image" src="https://github.com/user-attachments/assets/467a60c7-fef4-40fc-877c-1be85a6c39b5" />



Demo video

2-minute walkthrough: https://drive.google.com/file/d/19Enx59GcRCIsMuA8znmetMBBEjYNMs0j/view
The video shows: logging in as a reporter and reporting a bug, logging in as the admin and assigning it, resolving it as the developer, adding a comment, and the dashboard counts changing.
