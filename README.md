# Delivery Tracking System

A MERN stack application to track deliveries with user management, roles, live status updates, and route visualization.

## Tech Stack
- Client: React, Vite, React Router, Zustand, Axios, TailwindCSS (if present)
- Server: Node.js, Express, MongoDB (Mongoose), JWT Auth, CORS, Dotenv

## Project Structure
- client/ — React frontend
- server/ — Express API backend
- shared/ — Shared utilities or types (if any)

## Screenshots / Demo
- Dashboard (Users):
  
  ![Users Page](docs/screenshots/users-page.png)

- Vehicles Management:
  
  ![Vehicles Page](docs/screenshots/vehicles-page.png)

- Live Tracking (GIF demo recommended):
  
  ![Live Tracking Demo](docs/screenshots/live-tracking.gif)

Place your images at `docs/screenshots/` and update the filenames above. GIF tip: 10–20s loop showing vehicle movement.

## Prerequisites
- Node.js LTS and npm
- MongoDB instance (local or cloud, e.g. MongoDB Atlas)
- A `.env` file in `server/` with required variables

Example `server/.env`:
```
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/delivery_tracker
JWT_SECRET=replace-with-strong-secret
JWT_EXPIRES_IN=7d
```

## Setup Instructions

### 1) Install dependencies
From the project root, install client and server dependencies:
```
npm --prefix client install
npm --prefix server install
```

### 2) Run the development servers
- Start backend API:
```
npm --prefix server run dev
```
- Start frontend:
```
npm --prefix client run dev
```
The client will typically run on http://localhost:5173 and the server on http://localhost:5000.

### 3) Build for production (optional)
- Client build:
```
npm --prefix client run build
```
- Server production start (example):
```
npm --prefix server run start
```

## Environment & Secrets
- Never commit real secrets. Use `.env` and keep it out of Git (already ignored).
- Environment variables used by the server:
  - `PORT`: HTTP port for the API (default 5000)
  - `MONGODB_URI`: MongoDB connection string
  - `JWT_SECRET`: Secret for signing JWTs (set a strong value in production)
  - `JWT_EXPIRES_IN`: Token TTL (e.g. `7d`)
- CORS is currently enabled with permissive defaults. If you need to restrict origins, configure `cors()` in `server/index.js`.

## Scripts (typical)
These may vary; check `client/package.json` and `server/package.json`.
- client: `dev`, `build`, `preview`
- server: `dev` (nodemon), `start`

## API Routes
Base URL: `/api`

- Auth
  - `POST /api/auth/register` — Create admin and return token
  - `POST /api/auth/login` — Login admin, returns `{ token, admin }`
  - `GET /api/auth/me` — Get current admin (requires `Authorization: Bearer <token>`, role `admin`)
  - `POST /api/auth/change-password` — Change admin password (requires `admin`)

- Users (admin only)
  - `GET /api/users` — List users, query: `q, role, page, limit, sort, dateFrom, dateTo`
  - `POST /api/users` — Create user `{ name, email, password }`
  - `PATCH /api/users/:id` — Update fields `{ name?, email?, password?, role? }`
  - `DELETE /api/users/:id` — Delete user

- Vehicles (admin only)
  - `GET /api/vehicles` — List with filters `q, type, status, dateFrom, dateTo, page, limit, sort`
  - `GET /api/vehicles/with-last` — List with derived activity status
  - `POST /api/vehicles` — Create vehicle `{ name, plate, type? }`
  - `PATCH /api/vehicles/:id` — Update fields `{ name?, plate?, type?, status?, assignedTo? }`
  - `DELETE /api/vehicles/:id` — Delete vehicle
  - `POST /api/vehicles/:id/assign` — Assign/unassign driver `{ userId|null }`

- Locations (admin only)
  - `POST /api/locations` — Append location `{ vehicleId, lat, lng, speed?, heading?, at? }`
  - `GET /api/locations/:vehicleId` — History with `from, to, limit`

- Health
  - `GET /api/health` — Liveness check

## Roles & Permissions
- Tokens include a `role` claim. Middleware `auth(requiredRole)` allows only matching roles.
- Current routes require `auth('admin')`, so only admins can access protected endpoints.
- Allowed roles for users (used in validation): `admin`, `dispatcher`, `driver`.

## WebSocket Streaming
- Namespace: `/tracking`
- Client events:
  - `join { vehicleId }` — Join a vehicle room
  - `leave { vehicleId }` — Leave a vehicle room
- Server emits to room on new location: `location { vehicleId, lat, lng, speed, heading, at }`

## GitHub
This repository contains both frontend and backend. Use the root `.gitignore` to avoid committing `node_modules`, build outputs, and environment files.

## License
Add your desired license here.
