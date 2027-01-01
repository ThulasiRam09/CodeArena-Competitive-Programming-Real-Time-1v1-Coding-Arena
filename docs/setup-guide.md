# CodeArena — Setup & Development Guide

## Prerequisites
- Java 21+
- Maven 3.9+
- Node.js 20+ & npm 10+
- Optional: Docker Desktop (for MySQL 8, Redis 7, and Judge0 CE)

## 1. Local Quick Start (Zero Docker Required)
The Spring Boot `dev` profile runs automatically with H2 (MySQL compatibility mode), an in-memory Redis fallback, and a sandboxed local execution adapter.

### Backend
```powershell
cd C:\Users\naina\OneDrive\Desktop\webApps\CodeArena\backend
mvn spring-boot:run
```
API runs at `http://localhost:8080/api/v1` and Swagger UI at `http://localhost:8080/swagger-ui.html`.

### Frontend
```powershell
cd C:\Users\naina\OneDrive\Desktop\webApps\CodeArena\frontend
npm install
npm run dev
```
App runs at `http://localhost:5173`.

## 2. Demo Accounts (Seeded in `dev` Profile Only)
Clearly marked demo credentials created by the seed loader (never used in production):
- **Standard User:** `alex.chen@codearena.dev` / `ArenaDemo!2026`
- **Rival Player (for 1v1 duels):** `maya.patel@codearena.dev` / `ArenaDemo!2026`
- **Admin:** `admin@codearena.dev` / `AdminDemo!2026`

## 3. Production / Docker Mode
```powershell
cd C:\Users\naina\OneDrive\Desktop\webApps\CodeArena\infrastructure
docker compose up -d
```
Set environment variables before starting the backend with `--spring.profiles.active=prod`:
- `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`
- `REDIS_HOST`, `REDIS_PORT`
- `JWT_SECRET` (minimum 32 random bytes, Base64-encoded)
- `JUDGE0_URL` (e.g. `http://localhost:2358`), `JUDGE0_API_KEY` (optional)
- `AI_PROVIDER_API_KEY` (optional, server-side only)
