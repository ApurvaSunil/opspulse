### Task 1: Review db.js and explain try/catch + process.exit(1)
- I asked: "Review my db.js and explain why we use try/catch and process.exit(1)"
- It gave: a general explanation (try/catch handles connection errors, exit code 1 signals failed startup). The first time it said db.js was empty because I hadn't saved the file.
- I verified: I saved the file and re-asked for a review of the real code. I ran the server to confirm "MongoDB connected", and tested a wrong MONGO_URI to confirm the app exits.
- Outcome: db.js final, connection works, I understand why the app should stop when the database is down.
## Task 2: Review app.js and explain how cors() works
- I asked: "check my app.js code and how does cors() work"
- It gave: a walkthrough of my app.js. It explained that app.use(cors()) adds CORS headers so a frontend on a different origin (React on port 5173, API on port 5000) is allowed to call the API. It also explained that express.json() parses JSON request bodies into req.body, and that middleware order matters. It noted that CORS is enforced by browsers only and is not authentication.
- I verified: Ran the server, opened /api/health, and confirmed { "status": "ok" }. Checked the Network tab and saw the access-control-allow-origin header in the response.
- Outcome: app.js kept as written. cors() is open to all origins for development. I will note in the README that production should restrict the origin.
## Task 3: Review server.js startup flow
- I asked: "explain server.js step by step and why dotenv is first"
- It gave: a step-by-step walkthrough of server.js (load env, import app, connect DB, listen on PORT). It warned that connectDB() is asynchronous but not awaited, so the server could start accepting requests before MongoDB was connected.
- I verified/changed: Ran the server and watched the startup order in the terminal. Moved app.listen into .then() after connectDB() (I used .then() instead of its async/await example; same effect). Re-ran and confirmed the log order flipped: "MongoDB connected" now prints before "Server running on port 5000". I also checked its dotenv claim: [write one sentence here, e.g. "dotenv must load first so process.env.MONGO_URI exists when connectDB() runs; db.js only reads it at call time, so its claim was a bit overstated for db.js itself"].
- Outcome: The server only accepts requests after the database is connected. If the connection fails, db.js exits the process, so the server never starts.