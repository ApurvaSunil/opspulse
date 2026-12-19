# Code0 usage log

## Task 1: Review db.js and explain try/catch + process.exit(1)
- I asked: "Review my db.js and explain why we use try/catch and process.exit(1)"
- It gave: a general explanation (try/catch handles connection errors, exit code 1 signals a failed startup). The first time it said db.js was empty because I hadn't saved the file.
- I verified: I saved the file and asked again, and it reviewed the real code. I ran the server and confirmed "MongoDB connected". My first MONGO_URI had a placeholder password, and the app exited with the error, which confirmed the failure path works.
- Outcome: db.js is final and the connection works. I understand why the app should stop when the database is down.

## Task 2: Review app.js and explain how cors() works
- I asked: "check my app.js code and how does cors() work"
- It gave: a walkthrough of app.js. It explained that app.use(cors()) adds CORS headers so a frontend on a different origin (React on port 5173, API on port 5000) can call the API, that express.json() parses JSON bodies into req.body, and that middleware order matters. It noted that CORS is enforced by browsers only and is not authentication.
- I verified: I ran the server, opened /api/health and confirmed { "status": "ok" }. I checked the Network tab and saw the access-control-allow-origin header in the response.
- Outcome: app.js kept as written. cors() is open to all origins for development; the README notes that production should restrict the origin.

## Task 3: Review server.js startup flow
- I asked: "check both server.js and app.js", then "explain server.js step by step and why dotenv is first"

- It gave: a step-by-step walkthrough of server.js (load env, import app, connect DB, listen on PORT). It warned that connectDB() is asynchronous but not awaited, so the server could accept requests before MongoDB is connected, and suggested an async startServer() wrapper.
- I verified/changed: At that point my server.js called connectDB() on its own line and then app.listen(). I moved app.listen into .then() after connectDB() (instead of its async/await wrapper, same effect). I re-ran the server and confirmed "MongoDB connected" now prints before "Server running on port 5000". I also checked its dotenv claim: dotenv has to load first so process.env.MONGO_URI exists, but db.js only reads it when connectDB() runs, so the claim was slightly overstated for db.js itself.
- Outcome: the server only accepts requests after the database is connected. If the connection fails, db.js exits the process, so the server never starts.

## Task 4: Security review of authController.js, then validation fix
- I asked: "Review authController.js for bugs and security problems. What happens if email or password is missing from the request body?"
- It gave: 4 findings. (1) The password is hashed before the schema's minlength check, so short or empty passwords get through. (2) A missing email or password causes a 500 instead of a 400. (3) error.message is sent to the client in 500 responses. (4) The 409 "Email already registered" response reveals which emails have accounts.
- I verified/changed: I understood why #1 happens: minlength checks the bcrypt hash, which is always long, not the original password. I told it to fix #1-#3 only, skipping #4 because most apps accept it on register (listed under known limitations). I noticed it missed that anyone can register with role "agent", since role comes from the request body, so I added that to known limitations too. I reviewed its plan before approving, and checked that its tests mock the User model so they don't write to my Atlas database. Its first test run needed another edit; it fixed that and re-ran. I then ran npm test myself (5 passed) and tested in Thunder Client that register without an email now returns 400.
- Outcome: express-validator validates register and login in the route, before the controller and before bcrypt runs. 500 responses are now generic and the real error is logged on the server.

## Task 5: Refactor duplicated validation middleware
- I asked: "Refactor authRoutes.js to import validateRequest from middleware/validate.js instead of defining it inline. Run the tests."
- It gave: moved the inline validateRequest into middleware/validate.js, updated the import in authRoutes.js, and ran the test suite (5 passed).
- I verified/changed: I read the diff to confirm only authRoutes.js changed and the inline copy was removed. The ticket routes needed the same validation, so sharing it avoids duplicating the code.
- Outcome: one shared validation middleware used by both auth and ticket routes, with the existing tests as a safety net.


## Task 6: Ticket route tests with mocked models
- I asked: "Write Jest + Supertest tests in ticketRoutes.test.js with mocked Ticket, TicketActivity and User models, JWTs signed with a test secret, covering 401, employee 403, resolve-without-notes 400, invalid transition 400, another employee's ticket 403, and a successful transition that writes an activity record. Show a plan first."
- It gave: a plan, then a test file with 6 tests. Its first run found no test file, so it created one and re-ran.
- I verified/changed: I read the plan before approving and chose to build on main since it only adds a test file. I ran npm test myself and read each test to understand which role, request and expected status it uses. I temporarily changed authorize('agent') to confirm a test failed, then restored it.
- Outcome: permission, validation, transition and audit-trail rules are covered by tests that don't touch the real database. They prove routing and permission logic; the real database queries I checked manually in Thunder Client and the UI.
