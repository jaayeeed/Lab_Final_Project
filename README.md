# Online Voting for a Club Election (SE331 Lab Final – Team 3)

Node.js + Express + MongoDB (Mongoose) backend, EJS + CSS frontend.

## Quick start

Open this `club-voting` folder (the one containing `package.json`) in VS Code, then run these in its terminal:

```bash
npm install
npm run seed      # 1 admin, 3 voters, 3 elections (upcoming / running / closed)
npm start         # http://localhost:3000
```

### If MongoDB won't connect
`backend/config/db.js` first tries Google/Cloudflare DNS, then your system DNS, and prints a hint if both fail.
- `querySrv ECONNREFUSED` / `ENOTFOUND`: DNS problem. Switch to a mobile hotspot, or set Windows DNS to 8.8.8.8.
- `Server selection timed out`: in Atlas, go to Network Access → Add IP Address → **Allow access from anywhere**. If it still fails, the Wi-Fi blocks port 27017, so use a hotspot.
- `bad auth`: the username or password in `.env` is wrong.

| Email | Password | Role |
|---|---|---|
| admin@club.test | Admin@1234 | admin |
| voter1@club.test | Voter@1234 | voter (hasn't voted in the running election) |
| voter2@club.test | Voter@1234 | voter (already voted, so use it to test the second-attempt message) |
| voter3@club.test | Voter@1234 | voter |

## Folder structure

```
club-voting/
├── .env                      MongoDB URI, session settings, AUTH_MODE
├── package.json
├── backend/
│   ├── server.js             starts the app after MongoDB connects
│   ├── app.js                Express setup, mounts all routes
│   ├── config/db.js          MongoDB connection                     [Shared]
│   ├── models/               User, Election, Candidate, Vote        [Shared]
│   ├── middleware/
│   │   ├── currentUser.js    stub login ↔ real session (20 min)     [Shared + M1 F2]
│   │   ├── auth.js           requireLogin / requireAdmin / requireVoter  [M1 F2]
│   │   └── flash.js          one-time messages                      [Shared]
│   ├── routes/
│   │   ├── auth.routes.js    register / login / logout              [M1 F1]
│   │   ├── admin.routes.js   elections + candidates (admin)         [M2 F3]
│   │   ├── election.routes.js  Upcoming / Running / Closed list     [M2 F4]
│   │   ├── vote.routes.js    election page, cast vote, results      [M3 F5]
│   │   └── receipt.routes.js receipt + My votes                     [M3 F6]
│   ├── utils/status.js       status computed from the current time  [Shared]
│   └── seed/seed.js          sample data                            [Shared]
└── frontend/
    ├── public/css/style.css
    └── views/
        ├── partials/         header, footer, badge                  [Shared]
        ├── error.ejs                                                [Shared]
        ├── auth/             login, register                        [M1]
        ├── admin/            dashboard, new election, manage        [M2]
        ├── elections/        index.ejs [M2], show.ejs [M3]
        └── votes/            My votes, receipt                      [M3]
```

## Stub login → real login
Set `AUTH_MODE` in `.env`:
- `stub`: every request runs as `STUB_USER_EMAIL`, or as the user whose id is in the `X-User-Id` header. Members 2 and 3 use this before real login is ready.
- `real`: real registration, login and the 20-minute session.

The switch lives in one file, `backend/middleware/currentUser.js`.

## How each rule is enforced
- **Signup:** the student ID must be exactly 8 digits, the email and student ID must be unique, and the password needs at least 8 characters. Passwords are stored as bcrypt hashes. Signup always creates a voter; the only admin is the one the seed script creates.
- **Sessions** expire 20 minutes after login. Voters get a 403 on admin pages. A logged-out user who opens any voting page is redirected to login.
- **Elections:** the end time must be after the start time. Candidates can be added or removed only before the start. An election that starts with fewer than 2 candidates is shown as cancelled and has no voting.
- **Status** (Upcoming, Running, Closed) is computed from the server clock on each request and never stored.
- **Voting** is allowed only while an election is running, only once per election, and only for a candidate in that election. A unique `(election, user)` index backs up the once-only rule.
- **Votes can't be changed:** there are no edit routes, and Mongoose hooks block any update to a vote.
- **Receipts:** each vote gets a unique code. The My votes page never reads which candidate was chosen.
- **Results** are shown only after voting closes.
