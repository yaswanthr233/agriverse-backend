# AgriVerse Backend — Node.js & TypeScript

A production-ready Node.js/Express/TypeScript backend for the **AgriVerse** agricultural platform, backed by Prisma and PostgreSQL.

## Features

- **Runtime & Language**: Node.js 20+ (LTS) & TypeScript 5.7+ with strict type checking.
- **REST Framework**: Express 4 with security middleware (Helmet, CORS, Morgan).
- **ORM & Database**: Prisma Client connected to PostgreSQL (Supabase).
- **Authentication**: JWT Bearer tokens with automatic refresh token rotation, bcrypt password hashing, and role-based access control (RBAC).
- **Validation**: Schema-driven request body/query validation using Zod.
- **Real-Time Notifications**: Server-Sent Events (SSE) streaming with keepalive heartbeats.
- **AI Integration**: Google Gemini 2.0 API chat assistant, crop recommendation engine, and image-based disease classification.
- **Live Weather**: Integrated with Open-Meteo for 16 Indian agricultural hubs with 7-day forecasts and agricultural advisory heuristics.
- **OpenAPI & Swagger UI**: Available at `/swagger-ui.html` and `/v3/api-docs`.
- **Health Probes**: `/health` and Spring Boot Actuator-compatible `/actuator/health`.

## Getting Started

### 1. Prerequisites
- Node.js 20+
- npm 10+
- PostgreSQL database instance

### 2. Environment Configuration
Copy `.env.example` to `.env` and configure your credentials:
```bash
cp .env.example .env
```

Key environment variables:
- `PORT`: Server port (default `8080`)
- `DATABASE_URL`: PostgreSQL connection string
- `JWT_SECRET`: Minimum 32-character secret key for JWT signing
- `CORS_ORIGINS`: Allowed origins (e.g. `http://localhost:5173`)
- `GEMINI_API_KEY`: Optional Google Gemini API key for AI assistant

### 3. Install Dependencies & Generate Prisma Client
```bash
npm install
npm run prisma:generate
```

### 4. Seed Demo Data (Optional)
To populate demo users, crops, products, schemes, and mandi prices:
```bash
npm run prisma:seed
```

Demo Credentials:
- Admin: `admin@agriverse.in` / `Password@123`
- Farmer: `farmer@agriverse.in` / `Password@123`
- Seller: `seller@agriverse.in` / `Password@123`
- Delivery: `delivery@agriverse.in` / `Password@123`
- Veterinarian: `vet@agriverse.in` / `Password@123`

### 5. Running the Application

**Development mode with live reload:**
```bash
npm run dev
```

**Build for production:**
```bash
npm run build
```

**Start production build:**
```bash
npm start
```

### 6. Running Tests
Execute the automated unit and API integration test suite:
```bash
npm test
```

## API Documentation
Once running, open your browser and navigate to:
- Interactive Swagger UI: `http://localhost:8080/swagger-ui.html`
- OpenAPI JSON Spec: `http://localhost:8080/v3/api-docs`
- Health Probe: `http://localhost:8080/health`
