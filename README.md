# AI-Enabled Hybrid Smart Queue Management System

Farmer Procurement Centres · Unified online + kiosk token queue · Real-time ETA · Digital Display · Voice Announcements

This repository contains a full-stack MERN application:

```
farmer-smart-queue/
├── backend/     Node.js + Express + MongoDB + Socket.IO API
└── frontend/    React + Vite + Tailwind CSS client
```

---

## 1. Core Concept

Smartphone users can remotely book procurement tokens and monitor live estimated
waiting time, while non-smartphone users can generate tokens through a physical
Smart Kiosk. **Both are dynamically merged into one capacity-aware queue** based on
booking slot, actual arrival time, service duration and counter availability, while a
digital display and voice announcement system guide farmers at the procurement centre.

The heart of the system is `backend/services/queueEngine.js` — read the comment block
at the top of that file for the full ordering and ETA algorithm.

---

## 2. Prerequisites

- Node.js 18+ and npm
- A MongoDB instance (local `mongod`, or a free MongoDB Atlas cluster)

---

## 3. Backend Setup

```bash
cd backend
cp .env.example .env     # edit MONGO_URI / JWT_SECRET / CLIENT_URL as needed
npm install
npm run seed              # populates demo data (see credentials below)
npm run dev                # starts the API on http://localhost:5000
```

### Backend environment variables (`backend/.env`)

| Variable | Description | Default |
|---|---|---|
| `PORT` | API port | `5000` |
| `NODE_ENV` | `development` / `production` | `development` |
| `CLIENT_URL` | Frontend origin, used for CORS + Socket.IO | `http://localhost:5173` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/farmer_smart_queue` |
| `JWT_SECRET` | Secret used to sign JWTs — **change this** | — |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `LATE_ARRIVAL_GRACE_MINUTES` | Grace period for late online check-ins | `15` |

---

## 4. Frontend Setup

```bash
cd frontend
cp .env.example .env      # edit VITE_API_URL / VITE_SOCKET_URL if not using defaults
npm install
npm run dev                # starts the client on http://localhost:5173
```

### Frontend environment variables (`frontend/.env`)

| Variable | Description | Default |
|---|---|---|
| `VITE_API_URL` | Base URL of the backend REST API | `http://localhost:5000/api` |
| `VITE_SOCKET_URL` | Base URL of the backend Socket.IO server | `http://localhost:5000` |

Run both servers side by side (two terminals) during development.

---

## 5. Sample Login Credentials (after running `npm run seed`)

| Role | Identifier | Password |
|---|---|---|
| Admin | `9000000001` | `Admin@123` |
| Staff (Centre A) | `9000000010` | `Staff@123` |
| Farmer (demo) | `F100001` or `9876543210` | `Farmer@123` |

The seed script also creates 98 additional random farmers, 3 procurement centres, 6
counters, 5 crop types, 6 services, slots for today, and 30 unified queue tokens
(mixed online/kiosk) with matching procurement and payment records.

---

## 6. Key Routes (Frontend)

| Route | Purpose |
|---|---|
| `/` | Landing page with live centre status |
| `/register`, `/login` | Farmer auth |
| `/dashboard` | Farmer dashboard (tokens, bookings, notifications) |
| `/book` | Multi-step online token booking |
| `/token/:tokenId` | Live token tracking |
| `/kiosk` | Fullscreen Smart Kiosk (for a touchscreen device) |
| `/display/:centreId` | Fullscreen Digital Queue Display (for a TV/monitor) |
| `/staff` | Staff counter operations dashboard |
| `/admin` | Admin dashboard, analytics, centre/crop/service/user management |

---

## 7. API Documentation (Backend)

Base URL: `http://localhost:5000/api`

### Auth
- `POST /auth/register` — register a farmer
- `POST /auth/login` — `{ identifier, password }` login for any role
- `GET /auth/me` — current user (auth required)
- `PATCH /auth/me` — update own profile (auth required)

### Centres & Catalog
- `GET /centres` — list active centres with live status
- `GET /centres/:id` — centre + counters
- `GET /centres/:id/slots?date=YYYY-MM-DD` — slots with crowd level + recommendation
- `POST /centres` *(admin)* — create centre
- `PATCH /centres/:id` *(admin)* — update centre
- `POST /centres/:id/counters` *(admin)* — add counter
- `PATCH /centres/counters/:counterId` *(admin)* — enable/disable counter
- `GET /crops`, `GET /services` — public catalog lookups

### Bookings (farmer, auth required)
- `POST /bookings` — create a booking
- `GET /bookings/my` — my bookings
- `DELETE /bookings/:id` — cancel
- `POST /bookings/:id/checkin` — check in on arrival (enters the unified queue)

### Kiosk (public — physical kiosk is the trust boundary)
- `GET /kiosk/verify/:identifier` — verify farmer by ID/mobile
- `POST /kiosk/token` — generate a walk-in token (same unified queue)

### Queue
- `GET /queue/:centreId?day=YYYY-MM-DD` — live unified queue for a centre
- `GET /queue/token/:tokenId` — single token status + farmers ahead
- `GET /queue/my/active` *(farmer)* — my active token(s)

### Counters (staff/admin)
- `POST /counters/:id/call-next`
- `POST /counters/:id/start`
- `POST /counters/:id/complete`
- `POST /counters/:id/skip`
- `POST /counters/:id/absent`
- `POST /counters/recall/:tokenId`

### Procurement
- `GET /procurement/my` *(farmer)*
- `GET /procurement/:id`
- `GET /procurement/by-token/:tokenId` *(staff/admin)*
- `PATCH /procurement/:id/status` *(staff/admin)* — update stage, weight, quality, etc.

### Payments
- `GET /payments/:farmerId`
- `PATCH /payments/:id` *(staff/admin)*

### Notifications (auth required)
- `GET /notifications`
- `PATCH /notifications/:id/read`
- `PATCH /notifications/read-all`

### Admin
- `GET /admin/dashboard?day=&centreId=`
- `GET /admin/analytics?days=7`
- `GET/POST/PATCH /admin/crops`
- `GET/POST/PATCH /admin/services`
- `GET/POST /admin/users`, `PATCH /admin/users/:id/status`

---

## 8. Real-Time Events (Socket.IO)

Clients join rooms via `joinCentre(centreId)`, `joinFarmer(farmerId)`, or
`joinDisplay(centreId)`. The server emits:

`queueUpdated`, `tokenCalled`, `etaUpdated`, `counterUpdated`,
`centreCapacityUpdated`, `procurementUpdated`, `paymentUpdated`, `notificationReceived`

---

## 9. Hardware Simulation

- **Smart Kiosk**: open `/kiosk` fullscreen on a touchscreen device (e.g. Raspberry Pi
  with a touch display). "Print Token" currently calls `window.print()` as a
  simulated printer integration — swap in real printer/ESC-POS SDK calls later.
- **Digital Queue Display**: open `/display/:centreId` fullscreen on a Raspberry Pi
  connected to a TV/LED monitor. It polls every 15s and also updates instantly via
  Socket.IO, including a synthesized voice announcement using the Web Speech API
  when staff click "Call Next".

---

## 10. Notes on Production-Readiness

- Passwords are hashed with bcrypt; JWTs are used for stateless auth with
  role-based route guards (`FARMER`, `STAFF`, `ADMIN`).
- Helmet, CORS allow-listing and a global rate limiter are enabled in `app.js`.
- All list/detail endpoints use real MongoDB queries — no hardcoded queue data
  outside of the optional seed script.
- The SMS/voice modules are structured with clear seams (`notificationService.js`,
  kiosk/display TTS) so real providers or additional languages can be added without
  touching call sites.
