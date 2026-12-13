# Event Ticket Booking System

A full-stack Event Ticket Booking System built as a Test-Driven Development (TDD) kata with Node.js, Express, TypeScript, SQLite (`better-sqlite3`), React, Tailwind CSS, Jest, Supertest, and Vitest.

## Live Links

- **Frontend (Vercel):** https://frontend-mljl.vercel.app
- **Backend API (Render):** https://event-ticket-booking-wbih.onrender.com
- **Health Check:** https://event-ticket-booking-wbih.onrender.com/health

> **Note on Render free tier:** Render free instances spin down when idle, so the very first API request after inactivity may take 30–50 seconds to wake up.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Backend API | Node.js, TypeScript, Express |
| Database | SQLite file via `better-sqlite3` |
| Validation | Zod (request shape validation) |
| Authentication | `bcryptjs` (password hashing), `jsonwebtoken` (JWT) |
| Backend Testing | Jest, `ts-jest`, Supertest |
| Frontend | Vite, React, TypeScript, Tailwind CSS |
| Frontend Testing | Vitest, React Testing Library, `jsdom` |
| CI/CD & Hosting | GitHub Actions, Render (backend), Vercel (frontend) |

---

## Folder Structure

```text
event-ticket-booking/
├── .github/workflows/
│   └── ci.yml                   # Runs backend coverage + build and frontend tests + build
├── backend/
│   ├── src/
│   │   ├── controllers/         # HTTP adapters (parse input -> call service -> return JSON)
│   │   ├── db/                  # SQLite schema, error helpers, idempotent seed logic
│   │   ├── domain/              # Pure business rules and domain types (no Express/SQL)
│   │   ├── errors/              # AppError hierarchy mapped to HTTP status codes
│   │   ├── http/                # asyncHandler and Zod parse helper
│   │   ├── middleware/          # JWT auth, requireAdmin, notFound, central errorHandler
│   │   ├── repositories/        # Repository interfaces + SQLite implementations
│   │   ├── routes/              # Express route definitions
│   │   ├── services/            # Business workflows (AuthService, EventService, BookingService, TokenService)
│   │   ├── app.ts               # Composition root: buildApp(options)
│   │   ├── config.ts            # Single file reading process.env
│   │   ├── seed.ts              # CLI entrypoint for seeding admin + sample events
│   │   └── server.ts            # Starts HTTP server and handles graceful shutdown
│   ├── tests/
│   │   ├── helpers/             # In-memory fake repositories
│   │   ├── integration/         # Supertest + real temporary SQLite file tests
│   │   └── unit/                # Fast isolated domain/service/middleware tests
│   ├── .env.example
│   ├── jest.config.js
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── api/                 # Single typed API client + Vitest tests
│   │   ├── auth/                # AuthContext (token/user storage + 401 redirect)
│   │   ├── components/          # Navbar, ticket-style EventCard, accessible BookingModal
│   │   ├── pages/               # AuthPage, EventsPage, MyBookingsPage, AdminPage
│   │   ├── utils/               # Currency and date formatting helpers
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── .env.example
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   └── package.json
├── prompts/                     # Unedited AI session exports
├── .gitignore
└── README.md
```

---

## Local Setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
```

Edit `backend/.env` with your local `JWT_SECRET` and `ADMIN_PASSWORD`, then seed the admin user and sample upcoming events:

```bash
npm run seed
npm run dev
```

The backend runs on `http://localhost:3001`.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
npm run dev
```

Open `http://localhost:5173`.

---

## Environment Variables

### Backend (`backend/.env.example`)

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | HTTP port Express listens on | `3001` |
| `NODE_ENV` | Runtime mode (`development`, `test`, `production`) | `development` |
| `DB_PATH` | Path to the SQLite database file | `./data/tickets.db` |
| `JWT_SECRET` | Secret used to sign and verify JWT tokens | `replace-with-a-long-random-secret` |
| `JWT_EXPIRES_IN` | Token lifetime | `1d` |
| `CORS_ORIGIN` | Allowed frontend origin(s), comma-separated | `http://localhost:5173` |
| `ADMIN_NAME` | Seeded admin display name | `Site Admin` |
| `ADMIN_EMAIL` | Seeded admin email | `admin@eventbook.local` |
| `ADMIN_PASSWORD` | Seeded admin password (min 6 chars) | `replace-with-admin-password` |

### Frontend (`frontend/.env.example`)

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Base URL of the backend API | `http://localhost:3001/api` |

---

## Running Tests & Coverage

### Backend (Jest + Supertest)

```bash
cd backend
npm test
npm run test:coverage
npm run build
```

### Frontend (Vitest + React Testing Library)

```bash
cd frontend
npm test
npm run build
```

### Test Report

- **Backend (`npm run test:coverage`):**
  - **Test Suites:** `14 passed, 14 total` (unit tests with fake repositories + integration tests against real temporary SQLite files and Supertest)
  - **Tests:** `93 passed, 93 total`
  - **Coverage:** `93.84%` Statements | `76.39%` Branches | `100%` Functions | `93.8%` Lines
- **Frontend (`npm test`):**
  - **Test Files:** `5 passed (5)`
  - **Tests:** `11 passed (11)`

---

## API Endpoints

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Health check (`{ "status": "ok" }`) |
| `POST` | `/api/auth/register` | Public | Register a new regular user (`role` is always `'user'`) |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT + public user profile |
| `GET` | `/api/events` | Authenticated | List upcoming events sorted earliest first |
| `GET` | `/api/events/search` | Authenticated | Filter by `q`, `name`, `code`, `venue`, `category`, `fromDate`, `toDate`, `minPrice`, `maxPrice` |
| `GET` | `/api/events/:id` | Authenticated | Get a single event by ID |
| `POST` | `/api/events` | Admin only | Create a new event (enforces unique event code) |
| `PUT` | `/api/events/:id` | Admin only | Update event details (enforces unique event code) |
| `DELETE` | `/api/events/:id` | Admin only | Delete an event |
| `POST` | `/api/events/:id/book` | Authenticated | Book `{ tickets }` for an upcoming event |
| `POST` | `/api/events/:id/add-seats` | Admin only | Add `{ seats }` to an event |
| `GET` | `/api/bookings/me` | Authenticated | List logged-in user's bookings with event metadata |
| `POST` | `/api/bookings/:id/cancel` | Booking owner | Cancel a confirmed booking before the event starts and restore seats |

---

## Design Decisions

- **Why a real SQLite file with `better-sqlite3`:** SQLite stores data in a real relational file on disk with foreign keys (`ON DELETE CASCADE`) and zero external DB server overhead. Synchronous `better-sqlite3` transactions (`db.transaction(fn).immediate()`) acquire a write lock immediately at the start of a booking, preventing two concurrent requests from overbooking the last seat.
- **Layered Architecture & Dependency Inversion:** Routes -> Controllers -> Services -> Repository Interfaces <- SQLite Repositories. Services depend on TypeScript interfaces (`UserRepository`, `EventRepository`, `BookingRepository`), allowing unit tests to run in-memory with fake repositories while production injects real SQLite implementations in `app.ts`.
- **Single Config & Composition Root:** `src/config.ts` is the only file reading `process.env`, and `buildApp(options)` wires the app explicitly so integration tests run in complete isolation with temporary database files.
- **Admin Security:** Public registration always assigns `role: 'user'`. Admins are provisioned strictly through the idempotent CLI seed script (`npm run seed`).
- **Central Error Handling:** Domain errors (`ValidationError` 400, `UnauthorizedError` 401, `ForbiddenError` 403, `NotFoundError` 404, `ConflictError` 409) extend `AppError` and are mapped to JSON responses in one Express error middleware.

---

## Screenshots

<!-- Add your screenshots after capturing the live or local app, for example:
![Login Screen](docs/screenshots/login.png)
![Upcoming Events](docs/screenshots/events.png)
![Booking Modal](docs/screenshots/booking-modal.png)
![My Bookings](docs/screenshots/my-bookings.png)
![Admin Event Management](docs/screenshots/admin.png)
-->
<img width="1359" height="675" alt="Screenshot 2026-12-13 135954" src="https://github.com/user-attachments/assets/ce335d69-266b-44f2-870f-0e408b812335" />
<img width="1349" height="632" alt="Screenshot 2026-12-13 140049" src="https://github.com/user-attachments/assets/c7c26477-e720-40e1-85ed-fb7ad024876e" />
<img width="1350" height="633" alt="Screenshot 2026-12-13 140138" src="https://github.com/user-attachments/assets/214775bc-4892-4d5b-aaea-dee0f181ac2a" />
<img width="1348" height="628" alt="Screenshot 2026-12-13 140241" src="https://github.com/user-attachments/assets/247b5e6d-4b1d-453e-abd5-0733e436088d" />
<img width="1350" height="629" alt="Screenshot 2026-12-13 140305" src="https://github.com/user-attachments/assets/5b171c36-f6f9-4869-b80c-710fea0212b4" />






---

## My AI Usage

I used **Antigravity (Google)** and **Claude** as pair-programming assistants while building this project:

- **How I used AI:**
  - Brainstorming the layered TypeScript folder structure and SQLite transaction strategy for concurrent seat booking.
  - Generating initial boilerplate, Red -> Green -> Refactor TDD test scaffolding, and React/Tailwind UI components.
  - Debugging deployment configuration issues (such as TypeScript `moduleResolution` on Render).
- **What I did myself:**
  - Verified and ran all Red -> Green -> Refactor test steps, Git commits, local seeding, and Render/Vercel deployments.
  - Reviewed and understood every line of backend and frontend code, error handling, and database queries.
- **Reflection:**
  - I am currently at a stage where I am continuously learning and improving as a developer, and I see AI as a senior mentor who guides me through the development process by explaining what to do, why it is needed, and how it works. AI helped me learn faster, explore better approaches, and overcome technical challenges, but I also had to verify its suggestions, understand the generated code, and make adjustments when necessary. I believe we are entering an era where writing every single line of code is becoming less important than understanding what we are building, why we are building it, and being able to take responsibility for the final result.

Complete, unedited AI session logs are included in the `prompts/` directory.
