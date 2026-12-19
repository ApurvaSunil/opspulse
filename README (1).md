# OpsPulse

**An IT incident management system** (a mini ServiceNow). Employees report technical problems, IT agents work them through a defined lifecycle, and every change is recorded in an audit trail.

Built with the MERN stack for the Frigga Cloud Labs Software Developer Intern assessment.

## Features

- **Role-based access.** Two roles: **Employee** (reports issues, sees only their own tickets) and **Agent** (sees all tickets, works them).
- **Authentication.** Register and login with JWT. Passwords are hashed with bcrypt.
- **Ticket lifecycle.** `open → in_progress → resolved`. No skipping steps and no reopening.
- **Auto-assignment.** The agent who moves a ticket to `in_progress` is assigned to it.
- **Resolution notes required.** A ticket cannot be resolved without notes (enforced on the server).
- **Audit trail.** Every ticket creation and status change is stored as a `TicketActivity` record (who, what, when) and shown as a timeline.
- **Validation and error handling.** Input validated with express-validator; clear 400/401/403/404 responses; generic 500 responses that do not leak internals.
- **Filtering and search.** Filter tickets by status and priority, and search by title.

## Technologies used

| Layer | Technology |
|---|---|
| Database | MongoDB Atlas, Mongoose |
| Backend | Node.js, Express |
| Frontend | React (Vite), React Router, Axios |
| Auth | JWT, bcryptjs |
| Validation | express-validator |
| Testing | Jest, Supertest |
| AI tool | Code0 (CodeZero) VS Code extension |

## Application architecture

```
opspulse/
├── server/
│   └── src/
│       ├── config/        db.js (MongoDB connection)
│       ├── models/        User, Ticket, TicketActivity
│       ├── controllers/   authController, ticketController
│       ├── routes/        authRoutes, ticketRoutes
│       ├── middleware/    auth.js (protect, authorize), validate.js
│       ├── app.js         builds the Express app (exported, used by tests)
│       └── server.js      connects to MongoDB, then starts listening
└── client/
    └── src/
        ├── pages/         Login, Tickets, TicketDetail
        ├── components/    Nav
        ├── api.js         Axios instance that attaches the JWT
        └── AuthContext.jsx
```

Design notes:

- `app.js` and `server.js` are separate so Supertest can import the app without opening a port or connecting to the database.
- The server only starts listening after MongoDB connects.
- Authorization runs in two steps: `protect` verifies the JWT (401 if invalid), then `authorize(role)` checks the role (403 if not allowed).
- The audit record's `actor` always comes from the verified JWT, never from the request body, so history cannot be forged by the client.

### API

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create an account |
| POST | `/api/auth/login` | Public | Returns a JWT and user |
| GET | `/api/health` | Public | Health check |
| POST | `/api/tickets` | Employee | Create a ticket |
| GET | `/api/tickets` | Logged in | List tickets (`?status=`, `?priority=`, `?search=`). Employees see only their own |
| GET | `/api/tickets/:id` | Logged in | Ticket plus its activity timeline. Employees can only view their own |
| PATCH | `/api/tickets/:id/status` | Agent | Change status (validated transitions) |

## Setup and installation

**Prerequisites:** Node.js 20+, npm, and a MongoDB Atlas cluster (free tier).

```bash
git clone https://github.com/YOUR-USERNAME/opspulse.git
cd opspulse
```

**Backend**

```bash
cd server
npm install
```

Create `server/.env` (see `server/.env.example`):

```
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/opspulse?retryWrites=true&w=majority
PORT=5000
JWT_SECRET=<a long random string>
JWT_EXPIRES_IN=1d
```

Generate a secret with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

**Frontend**

```bash
cd ../client
npm install
```

## Running the application

Use two terminals:

```bash
# Terminal 1: API on http://localhost:5000
cd server
npm run dev

# Terminal 2: React app on http://localhost:5173
cd client
npm run dev
```

To try it: register one **employee** and one **agent** account, create a ticket as the employee, then log in as the agent to work it.

## Testing

```bash
cd server
npm test
```

- **Automated (Jest + Supertest):** auth route validation. Missing or invalid fields return 400 before any controller code runs, server errors return a generic message, and the User model is mocked so the tests never touch the real database.
- **Manual API testing (Thunder Client):**

| Scenario | Expected |
|---|---|
| No token | 401 |
| Employee changes ticket status | 403 |
| Agent creates a ticket | 403 |
| Ticket without priority | 400 |
| Resolve without notes | 400 |
| Resolve an `open` ticket (skip a step) | 400 |
| Employee opens another employee's ticket | 403 |
| Valid transitions `open → in_progress → resolved` | 200, with 3 audit entries |

## Screenshots

![Login](docs/screenshots/login.png)
![Ticket list](docs/screenshots/tickets.png)
![Ticket detail and timeline](docs/screenshots/detail.png)
![API validation](docs/screenshots/api-validation.png)
![Tests passing](docs/screenshots/tests.png)

## AI development experience (Code0)

I used the **Code0 (CodeZero) VS Code extension** throughout development, mainly to review code, find security issues, and refactor. It reads the connected repository, so I learned to save files before asking it anything, since it reads from disk. I treated its output as a second opinion: I reproduced or tested what it claimed, decided which suggestions to accept, and noted what it missed. The full log is in [CODE0_LOG.md](CODE0_LOG.md). Five specific tasks:

### Task 1: Review of `db.js` (database connection)
- **Asked:** to review my `db.js` and explain why it uses try/catch and `process.exit(1)`.
- **How it helped:** its first answer was generic because it saw an empty file (I had not saved). After saving and asking again, it reviewed my real code and explained that the app should stop when it cannot reach MongoDB, and that exit code 1 signals a failed startup.
- **Verified myself:** the connection worked against Atlas. When my first `MONGO_URI` still had a placeholder password, the app logged the error and exited, which confirmed the failure path.
- **Outcome:** `db.js` kept as written.

### Task 2: Review of `app.js` and how `cors()` works
- **Asked:** to check `app.js` and explain how `cors()` works.
- **How it helped:** it explained middleware order, `express.json()` parsing `req.body`, and that CORS headers let a browser app on another origin call the API.
- **Verified myself:** the React app on `localhost:5173` successfully calls the API on `localhost:5000`.
- **Outcome:** `cors()` is open for development; restricting the origin in production is listed under limitations.

### Task 3: Review of the `server.js` startup flow
- **Asked:** to explain `server.js` step by step and why `dotenv` is called first.
- **How it helped:** it walked through the startup order and flagged that `connectDB()` is asynchronous, so the server could begin listening before the database is ready.
- **Verified myself:** I made sure the server only calls `app.listen` inside `.then()` after the connection, and confirmed in the terminal that "MongoDB connected" now prints before "Server running". I also checked its `dotenv` claim: `db.js` only reads `process.env` when `connectDB()` runs, so its claim was slightly overstated for that file. Loading `dotenv` first still matters for files that read env vars at load time.
- **Outcome:** the server accepts requests only after MongoDB is connected.

### Task 4: Security review of the auth controller, then validation fix
- **Asked:** to review `authController.js` for bugs and security problems and say what happens when email or password is missing.
- **How it helped:** it found four issues: (1) the password is hashed before the schema's `minlength` check, so short or empty passwords pass; (2) missing fields cause a 500 instead of a 400; (3) `error.message` is returned to clients; (4) the 409 response reveals which emails are registered.
- **Verified myself:** I chose to fix 1–3 and skip 4 (documented under limitations), and told it to show a plan first. I read the plan and checked that its tests mock the User model so they do not write to my database. I confirmed in Thunder Client that missing fields now return 400, and ran `npm test` myself. It did not flag that anyone can register as an agent, so I added that to the known limitations.
- **Outcome:** express-validator validates register and login in the route, before the controller and before bcrypt; 500 responses are generic and the real error is logged on the server.

### Task 5: Refactor duplicated validation middleware
- **Asked:** to move the inline `validateRequest` function from `authRoutes.js` into `middleware/validate.js` and run the tests.
- **How it helped:** it extracted the function, updated the import, and ran the suite.
- **Verified myself:** I read the diff to confirm only `authRoutes.js` changed and the inline copy was removed, and the 5 existing tests passed before and after. The ticket routes now share the same middleware.
- **Outcome:** one shared validation middleware used by both auth and ticket routes.

## Known limitations

- Any user can register as an `agent` (the role is chosen at sign-up). A real system would have an admin assign agent roles.
- Resolved tickets cannot be reopened. This was a deliberate scope decision.
- The ticket update and its audit record are two separate writes, not one database transaction, so a crash between them could leave a missing audit entry.
- CORS is open to all origins and Atlas allows any IP (`0.0.0.0/0`), for development convenience. Both should be restricted in production.
- The JWT is stored in `localStorage`. An httpOnly cookie would be safer.
- Registration reveals whether an email is already registered (409 response).
- No pagination on the ticket list.
- Automated tests cover the auth routes. Ticket workflows were verified manually (see Testing).

## Future improvements

- SLA timers per priority (response and resolution deadlines, with breach flags)
- Admin role to manage agents
- Ticket comments, email notifications, and reopening resolved tickets
- Dashboard with counts by status and priority
- Automated tests for the ticket endpoints
