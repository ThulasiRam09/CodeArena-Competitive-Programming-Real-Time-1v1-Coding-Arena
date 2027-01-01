<p align="center">
  <img src="docs/assets/hero-banner.svg" alt="CodeArena — 3D Obsidian Gold Banner" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Java-21-0C0C0D?style=for-the-badge&labelColor=1B1B1D&color=D6B875&logo=openjdk&logoColor=F0D99A" alt="Java 21" />
  <img src="https://img.shields.io/badge/Spring_Boot-3.4-0C0C0D?style=for-the-badge&labelColor=1B1B1D&color=B89B5E&logo=springboot&logoColor=F0D99A" alt="Spring Boot 3.4" />
  <img src="https://img.shields.io/badge/React-19-0C0C0D?style=for-the-badge&labelColor=1B1B1D&color=D6B875&logo=react&logoColor=F0D99A" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5-0C0C0D?style=for-the-badge&labelColor=1B1B1D&color=B89B5E&logo=typescript&logoColor=F0D99A" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Monaco_IDE-Dark_Obsidian-0C0C0D?style=for-the-badge&labelColor=1B1B1D&color=D6B875" alt="Monaco IDE" />
  <img src="https://img.shields.io/badge/Three.js-WebGL2-0C0C0D?style=for-the-badge&labelColor=1B1B1D&color=B89B5E&logo=threedotjs&logoColor=F0D99A" alt="Three.js WebGL2" />
  <img src="https://img.shields.io/badge/WebSocket-STOMP-0C0C0D?style=for-the-badge&labelColor=1B1B1D&color=D6B875" alt="WebSocket STOMP" />
  <img src="https://img.shields.io/badge/Docker-Judge0_CE-0C0C0D?style=for-the-badge&labelColor=1B1B1D&color=B89B5E&logo=docker&logoColor=F0D99A" alt="Docker Judge0 CE" />
</p>

<p align="center">
  <a href="#-platform-highlights"><strong>Features</strong></a> &nbsp;·&nbsp;
  <a href="#-3d-system-architecture"><strong>Architecture</strong></a> &nbsp;·&nbsp;
  <a href="#-run-locally-zero-docker-required--dev-profile"><strong>Run Locally</strong></a> &nbsp;·&nbsp;
  <a href="#-demo-accounts-dev-profile-only"><strong>Demo Accounts</strong></a> &nbsp;·&nbsp;
  <a href="#-docker--production-mode-prod-profile"><strong>Docker Prod</strong></a> &nbsp;·&nbsp;
  <a href="#-tech-stack"><strong>Tech Stack</strong></a>
</p>

---

> **COMPETE. CODE. CONQUER.**
>
> **CodeArena** is a full-stack competitive programming platform built with **React 19 + TypeScript + Vite + Tailwind + Monaco Editor + Three.js/WebGL2** on the frontend and **Java 21 + Spring Boot 3.4 + Spring Security (JWT) + WebSocket/STOMP + JPA + Redis / Judge0 CE** on the backend.

---

## ✦ Platform Highlights

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>◈ Professional Monaco IDE Workspace</h3>
      <ul>
        <li>Split-pane resizable editor with always-dark <strong>Obsidian Gold</strong> Monaco theme</li>
        <li>Multi-language support: <strong>Java, Python, C, C++, JavaScript</strong></li>
        <li>Auto-saved per-problem/per-language drafts, font controls, word wrap, reset &amp; fullscreen</li>
        <li>Separate <strong>Run</strong> (visible cases), <strong>Custom Input</strong> (non-scored), and <strong>Submit</strong> (hidden cases)</li>
        <li>Problem notes, bookmarks, revision list, reactions, discussions, and prev/next navigation</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>◈ Real-Time Arena &amp; Multiplayer Rooms</h3>
      <ul>
        <li>Create private rooms with invite codes, problem selection (up to 3), and custom duration</li>
        <li>Live duel lobby with <strong>STOMP WebSocket</strong> updates (<code>/topic/arena/{roomCode}</code>)</li>
        <li>Countdown timers, participant status, live leaderboard, and finish controls</li>
        <li>Private room access control to prevent unauthorized access</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>◈ Rated Contests &amp; Global Leaderboard</h3>
      <ul>
        <li>Upcoming, active, and completed contests with public &amp; private invite-code modes</li>
        <li>Live STOMP contest scoreboard updates (<code>/topic/contest/{slug}</code>)</li>
        <li>Dedicated contest problem tracking, submissions, ratings, and global standings</li>
        <li>Achievement engine with <strong>10 earned badges</strong> unlocked from real activity</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>◈ Scalable Problem Bank &amp; Admin Console</h3>
      <ul>
        <li><strong>50 seeded problems</strong> compliant with strict test-case standards: <strong>3 visible</strong> + <strong>5 Easy / 7 Medium / 9 Hard-Expert hidden</strong></li>
        <li>Built-in <strong>Admin Bulk JSON Importer</strong> (<code>POST /api/v1/admin/problems/import</code>) ready to ingest up to <strong>150 problems</strong></li>
        <li>Search by title or ID, difficulty/topic/status filters (<code>solved</code>, <code>unsolved</code>, <code>attempted</code>, <code>revision</code>)</li>
        <li>Admin-friendly collapsible top/side navigation toggle persisted across sessions</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>◈ Obsidian Gold / Warm Ivory Design System</h3>
      <ul>
        <li>Default dark theme <strong>Obsidian Gold</strong> (<code>#0C0C0D</code> · <code>#1B1B1D</code> · <code>#D6B875</code>) &amp; light theme <strong>Warm Ivory</strong> (<code>#F5F2EB</code> · <code>#FFFFFF</code> · <code>#A88743</code>)</li>
        <li>Zero-flash theme persistence via <code>localStorage</code> with smooth CSS-variable transitions</li>
        <li>Editorial 12-column dashboard with GitHub-style gold activity heatmap, daily challenge, and topic analytics</li>
        <li>Three.js / WebGL2 atmospheric particle canvas &amp; responsive mobile drawer</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>◈ Secure Sandboxed Execution</h3>
      <ul>
        <li><strong>Judge0 CE</strong> integration (<code>prod</code>) with CPU limits, memory limits, and <code>enable_network: false</code></li>
        <li>Local temp-directory timeout executor (<code>dev</code>) for zero-Docker startup</li>
        <li>Per-user <strong>submission rate limiting</strong> (HTTP <code>429</code>) and hidden test-case isolation</li>
        <li>Hidden inputs and expected outputs are never sent to the frontend</li>
      </ul>
    </td>
  </tr>
</table>

---

## ◈ 3D System Architecture

<p align="center">
  <img src="docs/assets/architecture-3d.svg" alt="CodeArena 3D Layered System Architecture" width="100%" />
</p>

Additional deep-dive documentation lives in [`docs/architecture.md`](docs/architecture.md) and [`docs/setup-guide.md`](docs/setup-guide.md).

---

## ◈ Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript 5, Vite, Tailwind CSS, Monaco Editor, Three.js (WebGL2), TanStack Query, STOMP/WebSocket |
| **Backend** | Java 21, Spring Boot 3.4, Spring Security (JWT + RBAC), Spring WebSocket/STOMP, Spring Data JPA, OpenAPI/Swagger |
| **Execution** | Judge0 CE (`prod`, isolated containers with CPU/memory/network limits) · Local timeout sandbox (`dev`) |
| **Database & Cache** | H2 file DB in MySQL compatibility mode (`dev`) · MySQL 8.0 & Redis 7 (`prod`) |
| **Infrastructure** | Docker Compose (`infrastructure/docker-compose.yml`), Vite dev proxy for `/api` & `/ws` |

---

## ◈ Repository Structure

```text
CodeArena/
├── backend/                     # Spring Boot 3.4 REST API, JWT auth, STOMP broker & judge adapters
│   ├── data/                    # Embedded H2 database (dev profile, relative to backend/)
│   ├── src/                     # Controllers, entities, repositories, services & DemoDataSeeder
│   └── pom.xml
├── frontend/                    # React 19 + TypeScript + Vite web application
│   ├── public/                  # Static assets & favicon
│   └── src/
│       ├── components/          # AppShell, Monaco workspace panels, badges, heatmaps, ThemeToggle
│       ├── graphics/            # Three.js / WebGL2 particle universe & cursor shaders
│       ├── pages/               # Landing, Dashboard, Problems, IDE, Arena, Contests, Leaderboard, Admin
│       └── styles/              # Obsidian Gold / Warm Ivory tokens, themes, layout & animations
├── infrastructure/
│   └── docker-compose.yml       # MySQL 8, Redis 7, Judge0 CE server/worker + Postgres/Redis
├── docs/
│   ├── assets/                  # 3D animated README SVGs (hero-banner.svg, architecture-3d.svg)
│   ├── architecture.md          # Detailed system architecture
│   └── setup-guide.md           # Extended environment setup guide
├── DEVELOPMENT_PROGRESS.md      # Phase-by-phase build & verification log
└── README.md
```

---

## ◈ Prerequisites

- **Java 21+**
- **Maven 3.9+**
- **Node.js 20+** and **npm 10+**
- *Optional (local code execution):* `python` on `PATH` for Python submissions, `gcc` / `g++` on `PATH` for C / C++ submissions (Java and JavaScript work out of the box with JDK 21 and Node.js)
- *Optional (production / sandboxed execution):* Docker Desktop (for MySQL 8, Redis 7, and Judge0 CE)

---

## ◈ Run Locally (Zero Docker Required — `dev` Profile)

The Spring Boot `dev` profile runs automatically using an embedded **H2** file database (`backend/data/codearena`, MySQL compatibility mode), an in-memory WebSocket broker (no Redis needed), and a local temp-directory execution adapter with timeouts.

You need **two terminals**.

### Terminal 1 — Backend (Spring Boot)

```powershell
cd C:\Users\naina\OneDrive\Desktop\webApps\CodeArena\backend
mvn spring-boot:run
```

> **Important:** Always run `mvn spring-boot:run` from inside the `backend/` folder so the relative H2 database path (`jdbc:h2:file:./data/codearena`) uses `backend/data/codearena` instead of creating a new empty database in the repository root.

### Terminal 2 — Frontend (Vite + React)

```powershell
cd C:\Users\naina\OneDrive\Desktop\webApps\CodeArena\frontend
npm install
npm run dev
```

Vite automatically proxies `/api` and `/ws` requests to `http://localhost:8080`.

### Local URLs

| Service | URL | Notes |
| --- | --- | --- |
| **Frontend App** | `http://localhost:5173` | React + Vite dev server |
| **Backend API** | `http://localhost:8080/api/v1` | REST API (`dev` profile) |
| **Swagger UI** | `http://localhost:8080/swagger-ui.html` | Interactive OpenAPI docs |
| **H2 Database Console** | `http://localhost:8080/h2-console` | JDBC URL: `jdbc:h2:file:./data/codearena` · User: `sa` · Password: *(empty)* |

---

## ◈ Demo Accounts (`dev` Profile Only)

Seeded automatically by `DemoDataSeeder` in the `dev` profile (never seeded in `prod`):

| Role | Email | Password |
| --- | --- | --- |
| **Standard User** | `alex.chen@codearena.dev` | `ArenaDemo!2026` |
| **Rival Player** *(for 1v1 Arena duels)* | `maya.patel@codearena.dev` | `ArenaDemo!2026` |
| **Admin** *(full Admin Console & bulk importer)* | `admin@codearena.dev` | `AdminDemo!2026` |

---

## ◈ Docker & Production Mode (`prod` Profile)

<details>
<summary><strong>Click to expand Docker Compose + Spring Boot <code>prod</code> setup</strong></summary>

### 1. Start infrastructure containers

```powershell
cd C:\Users\naina\OneDrive\Desktop\webApps\CodeArena\infrastructure
docker compose up -d
```

This starts:
- **MySQL 8** on `localhost:3306`
- **Redis 7** on `localhost:6379`
- **Judge0 CE** on `localhost:2358` (with its own Postgres and Redis containers)

### 2. Set environment variables and start the backend

```powershell
cd C:\Users\naina\OneDrive\Desktop\webApps\CodeArena\backend

$env:DB_URL = "jdbc:mysql://localhost:3306/codearena?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_USERNAME = "codearena"
$env:DB_PASSWORD = "codearena_dev_pass"
$env:REDIS_HOST = "localhost"
$env:REDIS_PORT = "6379"
$env:JWT_SECRET = "<base64-encoded-32-byte-random-secret>"
$env:JUDGE0_URL = "http://localhost:2358"
# Optional:
# $env:JUDGE0_API_KEY = ""
# $env:CORS_ALLOWED_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173"

mvn spring-boot:run -Dspring-boot.run.profiles=prod
```

*(In `prod` mode, Hibernate uses `ddl-auto: validate` and `seed-demo-data` is disabled.)*

</details>

<details>
<summary><strong>Build & Verification Commands</strong></summary>

### Backend compile check

```powershell
cd C:\Users\naina\OneDrive\Desktop\webApps\CodeArena\backend
mvn -q compile
```

### Frontend typecheck & production build

```powershell
cd C:\Users\naina\OneDrive\Desktop\webApps\CodeArena\frontend
npm run build
```

*(Runs `tsc --noEmit && vite build` and outputs to `frontend/dist/`.)*

</details>

<details>
<summary><strong>Troubleshooting</strong></summary>

- **Missing seeded data / empty database:** Make sure you started `mvn spring-boot:run` from inside `backend/`, not the repo root.
- **Port `8080` or `5173` already in use:** Stop the process using that port (PowerShell: `Get-NetTCPConnection -LocalPort 8080, 5173 -ErrorAction SilentlyContinue`), or override the backend port with `$env:SERVER_PORT = "8081"`.
- **C / C++ submissions fail in `dev` mode:** The local dev executor requires `gcc` / `g++` installed on your `PATH`. For full isolated multi-language execution, run Judge0 CE via Docker and use the `prod` profile (or set `EXECUTION_MODE=judge0`).
- **Session / API errors after switching branches or restarting:** Clear site storage (`localStorage`) or sign out and sign back in at `http://localhost:5173/auth/login`.
- For additional architecture notes, see [docs/setup-guide.md](docs/setup-guide.md).

</details>

---

<p align="center">
  <sub>Built with precision in <strong>Obsidian Gold</strong> &amp; <strong>Warm Ivory</strong> · Track development phases in <a href="DEVELOPMENT_PROGRESS.md"><code>DEVELOPMENT_PROGRESS.md</code></a></sub><br/>
  <sub><strong>COMPETE. CODE. CONQUER.</strong></sub>
</p>
---

<div align="center">

**Author:** Thulasi Ram · [![GitHub](https://img.shields.io/badge/GitHub-ThulasiRam09-181717?style=flat-square&logo=github)](https://github.com/ThulasiRam09)

If you find this project useful, consider giving it a ⭐ on GitHub!

</div>
