# PaySphere — Smart Digital Payment Platform

PaySphere is a full-stack MERN digital payment application designed as a personal project. It simulates a modern fintech wallet and peer-to-peer (P2P) payment ecosystem with double-entry ledger accounting, atomic MongoDB transactions, QR code payments, Razorpay Test Mode integration, and a role-based Admin Console.

**Academic Notice:** PaySphere operates strictly as a demo/test-mode payment platform. No real bank transfers or live financial charges occur.


## Key Features
- **Authentication & Security:** Argon2id password hashing, short-lived JWT access tokens (in-memory), HTTP-only rotating refresh tokens with reuse detection, RBAC (`USER` / `ADMIN`), Helmet, rate limiting, and Zod validation.
- **Digital Wallet & Double-Entry Ledger:** Automatic INR demo wallet on registration, integer-paise storage (zero floating-point drift), balanced `DEBIT`/`CREDIT` ledger entries, and downloadable PDF statements.
- **Atomic P2P Money Transfers:** MongoDB ACID multi-document transactions, `Idempotency-Key` duplicate prevention, self-transfer blocking, and real-time notifications.
- **QR Code Payments:** Opaque `PS_USR_...` QR generation, PNG download, and live camera/image scanning via `html5-qrcode`.
- **Razorpay Test Mode:** Server-side order creation, HMAC SHA256 signature verification, idempotent webhook handling, and a clearly labelled Local Dev Mock Mode fallback.
- **Admin Console:** Platform metrics, monthly volume charts, user blocking (with instant session revocation), transaction monitoring, and immutable audit logs.


## Technology Stack
- **Frontend:** React.js (Vite), Tailwind CSS, React Router DOM, Axios, Context API, Lucide React, Recharts, React Hot Toast, `html5-qrcode`, jsPDF.
- **Backend:** Node.js, Express.js, MongoDB Atlas, Mongoose, Argon2, JWT, Zod, Razorpay Node SDK, QRCode, Helmet, Express Rate Limit.
- **Testing & Deployment:** Jest, Supertest, Vercel (Frontend), Render (Backend), MongoDB Atlas (Database).


## System Architecture
- **3-Tier Decoupled Architecture:** React SPA (`frontend` branch) communicates over HTTPS REST APIs with the Express.js API (`backend` branch), which persists transactional state in a MongoDB Atlas Replica Set.
- **Database Models (8 Collections):** `User`, `Wallet`, `Transaction`, `LedgerEntry`, `PaymentOrder`, `Notification`, `AuditLog`, and `RefreshToken` (with TTL auto-expiry).


## API Overview
- **Auth:** `POST /api/auth/register`, `/login`, `/refresh`, `/logout`, `/forgot-password`, `/reset-password`, `GET /api/auth/me`
- **Users:** `GET /api/users/search`, `GET /api/users/:id`, `PUT /api/users/profile`
- **Wallet:** `GET /api/wallet`, `/balance`, `/statement`
- **Transfers:** `POST /api/transfers`, `GET /api/transfers`, `GET /api/transfers/:id`
- **QR:** `GET /api/qr/my-code`, `POST /api/qr/resolve`
- **Payments:** `POST /api/payments/create-order`, `/verify`, `/webhook`
- **Notifications:** `GET /api/notifications`, `PUT /api/notifications/:id/read`
- **Admin:** `GET /api/admin/dashboard`, `/users`, `/transactions`, `/audit-logs`, `PUT /api/admin/users/:id/status`


## Local Setup & Installation

### 1. Backend
```bash
cd server
npm install
cp .env.example .env   # Add your MONGODB_URI and JWT secrets
npm run seed           # Seeds 1 admin + 5 demo users (₹10,000 each)
npm run dev            # Runs on http://localhost:5000
```

### 2. Frontend
```bash
cd client
npm install
cp .env.example .env   # VITE_API_BASE_URL=http://localhost:5000/api
npm run dev            # Runs on http://localhost:5173
```

### 3. Demo Credentials
```
Admin Console (/admin/login): admin@paysphere.dev / Admin@123

Demo Users (/login):
aarav@paysphere.dev / Demo@123
priya@paysphere.dev / Demo@123
rohan@paysphere.dev / Demo@123
```


## Live Website Link
[PaySphere](https://pay-sphere-ochre.vercel.app)
