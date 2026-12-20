# StockHub

**StockHub** is a full-stack Warehouse Management System built with Next.js, Express, and MongoDB for managing inventory, orders, shipments, and warehouse operations.

![StockHub Dashboard](app-preview.png)

## Features

- **Dashboard:** KPI cards with 5-second polling, order trend & most-purchased-items charts, low-stock alerts, and a recent activity feed.
- **Inventory:** Search, filter, paginate, and manage stock with unique SKUs, reserved vs. available quantities, low-stock badges, and `StockMovement` logs.
- **Orders:** Order lifecycle (`Processing` → `Delivered` / `Cancelled`) with backend totals, stock reservation, and duplicate-deduction safeguards.
- **Shipments:** Create shipments for eligible orders with carrier, tracking number, dispatch/ETA dates, and status tracking (`Preparing`, `In Transit`, `Delivered`, `Cancelled`).
- **Settings:** User profile management and password updates.
- **Auth:** JWT authentication with HTTP-only cookies, bcrypt password hashing, and protected routes.

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js (App Router), React, TypeScript, Tailwind CSS, Lucide React, Recharts |
| **Backend** | Node.js, Express, TypeScript, Zod |
| **Database** | MongoDB, Mongoose |
| **Testing & DevOps** | Vitest, Supertest, Docker, Docker Compose, ESLint |

## Project Structure

```text
├── frontend/       # Next.js App Router UI, components, and API client
├── backend/        # Express REST API, Mongoose models, services, and tests
├── compose.yml     # Multi-container setup (frontend, backend, mongodb)
├── .env.example    # Environment variable template
└── package.json    # Root workspace scripts
```

## Getting Started

### Prerequisites

- **Docker & Docker Compose** (recommended), or
- **Node.js 20+** and a running **MongoDB** instance (`localhost:27017`)

### 1. Environment Setup

Copy the example environment file and update values as needed:

```bash
cp .env.example .env
```

| Variable | Description | Default / Example |
| --- | --- | --- |
| `PORT` | Backend server port | `5000` |
| `FRONTEND_URL` | Allowed CORS origin | `http://localhost:3000` |
| `NEXT_PUBLIC_API_URL` | Public API base URL for frontend | `http://localhost:5000/api/v1` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/stockhub` |
| `JWT_SECRET` | Secret key for signing JWTs | `your_jwt_secret_key_here` |

### 2. Run with Docker (Recommended)

```bash
docker compose up -d --build
```

- **Frontend:** [http://localhost:3000](http://localhost:3000)
- **Backend API:** [http://localhost:5000/api/v1](http://localhost:5000/api/v1)
- **Health Check:** [http://localhost:5000/api/v1/health](http://localhost:5000/api/v1/health)

To stop containers:

```bash
docker compose down        # Preserve database volume
docker compose down -v     # Stop and remove database volume
```

### 3. Run Locally (Without Docker)

Ensure MongoDB is running, then install dependencies and start both servers in separate terminals:

```bash
npm --prefix backend install && npm run dev:backend
npm --prefix frontend install && npm run dev:frontend
```

## Database Seeding & Default Login

Create the default admin user or populate sample data:

```bash
npm run seed          # Create default admin user only
npm run seed:dummy    # Seed sample inventory, orders, and shipments
```

With Docker:

```bash
docker compose exec backend npm run seed:dummy
```

**Default Admin Credentials:**
- **Email:** `admin@stockhub.com`
- **Password:** `admin123`

## API Overview

All endpoints are prefixed with `/api/v1`:

- `/auth` — Login, logout, current user, profile, and password updates
- `/dashboard` — Aggregated KPIs, order trends, low-stock items, and activity feed
- `/inventory` — Inventory CRUD, stock adjustments, and movement history
- `/orders` — Order CRUD and status transitions
- `/shipments` — Shipment creation and status updates
- `/health` — Service health status

## Testing & Verification

```bash
npm test                              # Run backend Vitest + Supertest suite
npm --prefix backend run build        # Type-check and compile backend
npm --prefix frontend run build       # Build frontend production bundle
npm --prefix frontend run lint        # Run frontend ESLint checks
```
