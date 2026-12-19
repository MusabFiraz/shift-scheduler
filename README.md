# Shift Scheduler
 
Manager-first shift scheduling for small food shops and retail stores. Managers enter each employee's agreed availability with a note on why, give plain-English rules, and the app builds a weekly schedule for the manager to review and approve.
 
## How it works
 
1. The manager talks with each employee and enters the agreed availability, plus a short note on why it was set.
2. The manager gives plain-English guidance (e.g. "keep Maria off closing").
3. An AI turns that guidance into structured rules, and a constraint solver (Google OR-Tools) builds the draft schedule. The AI parses and explains; the solver decides.
4. The manager reviews and approves.
5. Approved shifts sync to employees' calendars.
6. If someone calls out, the app ranks who can cover and texts candidates; the manager approves with one tap.
 
## Tech stack
 
- **Database:** PostgreSQL
- **Backend:** Node.js, Express, bcrypt, JSON Web Tokens (stored in an httpOnly cookie), cors, cookie-parser
- **Frontend:** React (Vite), React Router, Material UI, plain `fetch` through one helper
- **Scheduling:** Google OR-Tools (planned)
- **Hosting:** AWS with a managed database (planned)
 
Why these: Vite for a fast dev server without server-side rendering the app doesn't need. React Router so each screen has its own URL (refresh, back button, and bookmarks work). Material UI for touch-friendly, phone-ready components. One `fetch` helper instead of a library, because it only needs to send the cookie, turn API errors into catchable errors, and handle expired sessions in one place.
 
## Project structure
 
```
db/
  schema.sql          original baseline schema
  migrations/         numbered changes, applied in order
server/
  index.js            Express routes and auth middleware
  db.js               PostgreSQL connection pool
client/
  src/
    api.js            the one function every API call goes through
    AuthContext.jsx   who is logged in, shared by every screen
    ProtectedRoute.jsx  redirects logged-out visitors to /login
    Layout.jsx        top bar and page width for logged-in pages
    theme.js          Material UI colors and shape
    pages/            Login, Signup, Employees, Availability, and their forms
```
 
## Database
 
Six tables: `businesses`, `users`, `employees`, `availability`, `schedules`, `shifts`. Every table except `businesses` carries a `business_id`, so many businesses can share one database without seeing each other's data.
 
To set it up locally, apply the baseline schema, then the migrations in order:
 
```
psql -U postgres -c "CREATE DATABASE shift_scheduler;"
psql -U postgres -d shift_scheduler -f db/schema.sql
psql -U postgres -d shift_scheduler -f db/migrations/001_create_businesses.sql
psql -U postgres -d shift_scheduler -f db/migrations/002_add_business_id.sql
psql -U postgres -d shift_scheduler -f db/migrations/003_roles_and_employee_link.sql
```
 
## Running the API
 
Requires Node 20.19 or newer.
 
```
cd server
npm install
```
 
Create `server/.env` (never commit this file) with:
 
```
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/shift_scheduler
JWT_SECRET=a-long-random-string
```
 
Generate a secret with:
 
```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
 
Then start the server:
 
```
npm run dev
```
 
The API runs at `http://localhost:3000`. Its CORS setting allows only the React dev origin, `http://localhost:5173`.
 
## Running the React app
 
In a second terminal, with the API already running:
 
```
cd client
npm install
npm run dev
```
 
The app runs at `http://localhost:5173`.
 
## API
 
Protected routes need the login cookie (`token`, httpOnly, 8 hours). The browser sends it automatically as long as requests use `credentials: 'include'`. Errors look like `{ "error": "message" }`, and validation errors may also include `"field"` so the front end can show the message under the right input.
 
| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/signup` | no | Create a business and its first manager in one transaction |
| POST | `/auth/login` | no | Check the password and set the login cookie |
| GET | `/auth/me` | yes | Who is logged in (name, email, business name) |
| POST | `/auth/logout` | no | Clear the login cookie |
| GET | `/employees` | yes | List employees (optional `?role=`) |
| POST | `/employees` | yes | Add an employee |
| DELETE | `/employees/:id` | yes | Remove an employee |
| GET | `/employees/:id/availability` | yes | List an employee's availability windows |
| POST | `/employees/:id/availability` | yes | Add a window (rejects overlaps) |
| DELETE | `/employees/:id/availability/:windowId` | yes | Remove a window |
| GET | `/health`, `/health/db` | no | Check the server and database |
 
## Security design
 
- **Multi-tenancy:** one shared database, every row tagged with `business_id`. The business id comes only from the signed token, never from the request body, URL, or query string, and every query filters on it.
- **Login cookie:** the token is stored in an httpOnly cookie, so JavaScript on the page cannot read it (limits the damage of an XSS bug). `SameSite=Lax` blocks the cookie on cross-site requests (CSRF), and `Secure` turns on in production.
- **Front-end route guard** is for user experience only. The server enforces access on every protected route.
- **Passwords** are hashed with bcrypt and never stored or logged in plain text.
- **Signup** runs in a single database transaction, so a failure never leaves a business without a manager.
- **Queries** are parameterized to prevent SQL injection, and all input is validated in the API (and checked again in the browser for faster feedback).
- **Secrets** live in `.env`, which is kept out of Git.
 
## Before real use
 
- Serve everything over HTTPS and set `NODE_ENV=production`.
- Move the allowed CORS origin into an environment variable.
- Add rate limiting on login.
- Clear out the test accounts.
- Treat employee names, phone numbers, and emails as personal data.
 
## Status
 
- [x] Database schema and migrations
- [x] Multi-tenant data model (`business_id` on every table)
- [x] Manager signup and login (bcrypt, JWT in an httpOnly cookie), logout, and expired-session handling
- [x] Employees API
- [x] Availability API with notes and overlap checks
- [x] React frontend for Phase 1: signup, login, protected pages, employees, availability, field-level errors, mobile-friendly layout
- [ ] Schedule generation with a solver and manager approval
- [ ] Plain-English rules (AI)
- [ ] Employee login, time-off requests, and shift swaps
- [ ] Calendar sync
- [ ] Call-out coverage
- [ ] AWS deployment