# EYOUTH-30904190400248-EventPulse

EventPulse is an **event management backend API** built as a final semester project.
Users can create accounts, browse/search events and register for them. Admins manage
events and send **real-time announcements** to attendees through Socket.io.

This repository contains **only the backend** (REST API + Socket.io) — no frontend.

---

## Technologies

| Tool | Purpose |
| --- | --- |
| Node.js + Express | HTTP server and REST API |
| MongoDB + Mongoose | Database and models |
| JWT (jsonwebtoken) | Authentication tokens |
| bcryptjs | Password hashing |
| express-validator | Request validation (HTTP 422 on failure) |
| Socket.io | Real-time announcements per event room |
| Jest + Supertest | Unit and integration tests |
| Swagger UI | Interactive API documentation at `/api-docs` |
| Vercel + MongoDB Atlas | Deployment target |

## Project structure

```
├── api/index.js          # serverless entry point for Vercel
├── src/
│   ├── app.js            # Express app (routes + middleware)
│   ├── server.js         # entry point: DB connection + HTTP server + Socket.io
│   ├── config/           # db.js (MongoDB), socket.js (Socket.io)
│   ├── controllers/      # auth, events, registrations, announcements
│   ├── routes/           # route definitions + validation chains
│   ├── middleware/       # requireAuth, requireRole, validate, errorHandler
│   ├── models/           # User, Event, Category, Registration, Message
│   ├── docs/             # OpenAPI/Swagger definition
│   └── utils/            # AppError, asyncHandler, generateToken
├── seed.js               # fills the database with sample data
├── tests/                # Jest + Supertest test suite
├── docs/EventPulse.postman_collection.json
└── vercel.json
```

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in your own values:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/eventpulse
JWT_SECRET=a-long-random-secret-string-of-your-own
JWT_EXPIRES_IN=7d
```

* `MONGO_URI` – local MongoDB or your MongoDB Atlas connection string.
  **Never commit the real `.env` file** — it is ignored by `.gitignore`.
* `JWT_SECRET` – any long random string. Change it for production.
* `JWT_EXPIRES_IN` – token lifetime, e.g. `7d`, `12h`, `30m`.

Optional (tests only): `TEST_MONGO_URI` – database used by Jest,
defaults to `mongodb://127.0.0.1:27017/eventpulse_test` so your real data is never touched.

### 3. Seed the database with sample data

```bash
npm run seed
```

Creates fake demo users, categories, events, registrations and announcements.

| Account | Email | Password |
| --- | --- | --- |
| Admin | admin@eventpulse.com | Password123 |
| Attendee | sara@example.com | Password123 |
| Attendee | omar@example.com | Password123 |

*(Sample identities for demonstration only — not real people.)*

### 4. Run the server

```bash
npm start        # production style
npm run dev      # nodemon auto-restart during development
```

Server: http://localhost:5000 · Health check: http://localhost:5000/health

### 5. Run the tests

```bash
npm test
```

Runs the full Jest + Supertest suite against a separate `eventpulse_test`
database (requires MongoDB to be running). Tests cover registration, login,
token handling, event CRUD, duplicate-registration protection (controller +
unique index), capacity limits and ownership rules.

### 6. API documentation

Interactive Swagger documentation is served at:

```
GET http://localhost:5000/api-docs
```

Click *Authorize*, paste your JWT from `/api/auth/login`, and you can call
protected endpoints directly from the browser.

A ready-made Postman collection is included at
`docs/EventPulse.postman_collection.json` (Postman → Import → File).
The login request saves its token automatically; admin requests use
`{{adminToken}}`, attendee requests use `{{token}}`.

---

## API overview

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Create account (attendee by default) |
| POST | `/api/auth/login` | Public | Login, returns JWT |
| GET | `/api/events` | Public | List events — filters (`category`, `city`, `startDate`, `endDate`), search (`search`), sorting (`sortBy=date\|registrations&order=asc\|desc`) and pagination (`page`, `limit`) combine freely |
| GET | `/api/events/:id` | Public | Event details (category + organizer populated) |
| POST | `/api/events` | Admin | Create event |
| PATCH | `/api/events/:id` | Admin | Update provided fields only |
| DELETE | `/api/events/:id` | Admin | Delete event (+ its registrations/messages) |
| POST | `/api/registrations` | Authenticated | Register current user for `{ eventId }`; duplicates and full events are rejected |
| GET | `/api/registrations/my` | Authenticated | My registrations with event details |
| DELETE | `/api/registrations/:id` | Authenticated | Cancel own registration (403 for others') |
| POST | `/api/announcements` | Admin | Save announcement `{ eventId, text }` and broadcast it live |
| GET | `/api/announcements/:eventId` | Public | Announcement history, oldest → newest |
| GET | `/health` | Public | Health check |

### Validation & errors

Invalid request bodies return **HTTP 422** with field-level details:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "email", "message": "Please provide a valid email address" }]
}
```

A central error handler maps Mongoose validation errors and invalid ids to 400,
duplicate keys to 409, custom `AppError`s to their status code, and anything
unexpected to a generic 500 (no stack traces are ever exposed).

### Real-time announcements (Socket.io)

1. Connect a socket client to the server root.
2. Emit `join-event` with the event id → the server places the socket in that
   event's room and confirms with `joined-event`.
3. When an admin calls `POST /api/announcements`, every socket in that room
   receives an `announcement` event containing the saved message (with sender).
4. Late joiners can still read all past announcements via the public history endpoint.

```js
const socket = io('http://localhost:5000');
socket.emit('join-event', eventId);
socket.on('announcement', (msg) => console.log(msg.text));
```

---

## Deployment

The project is prepared for **Vercel** (API) + **MongoDB Atlas** (database).

### MongoDB Atlas

1. Create a free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas).
2. Create a database user (Database Access) and allow network access
   (Network Access → add your IP or 0.0.0.0/0 for demos).
3. Copy the connection string, e.g.
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/eventpulse`
   and keep it for the next step.

### Vercel

The repo contains `vercel.json` (routes every request to the serverless
function in `api/index.js`) and `src/config/db.js` reuses warm connections,
which suits serverless.

1. Push the project to GitHub.
2. On [vercel.com](https://vercel.com): Add New → Project → import the repo.
3. Add Environment Variables (Project Settings → Environment Variables):
   `MONGO_URI` (your Atlas string), `JWT_SECRET`, `JWT_EXPIRES_IN=7d`.
4. Deploy. Vercel assigns the public URL after the first deployment —
   update `servers.url` in `src/docs/swagger.js` if you want it shown in /api-docs.
5. Verify the deployment with `GET <your-url>/health` → `{"status":"ok"}`.

> **Note:** serverless functions cannot hold WebSocket connections open, so the
> Socket.io live push works locally/on a persistent host. On Vercel, clients can
> still read all announcements through `GET /api/announcements/:eventId`.
> Seeding can be done once against Atlas from your machine with `npm run seed`
> (set `MONGO_URI` in `.env` to the Atlas string).

### Security notes

* `.gitignore` excludes `node_modules/`, `.env`, logs and coverage output —
  no passwords or JWT secrets ever reach GitHub.
* Passwords are bcrypt-hashed before saving and excluded from query results.
* All write endpoints require authentication; admin endpoints additionally
  require the `admin` role.
