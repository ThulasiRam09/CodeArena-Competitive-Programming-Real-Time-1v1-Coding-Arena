# CodeArena — System Architecture & API Contract

## 1. High-Level Architecture

```mermaid
flowchart LR
  Client["React 19 + Vite + TypeScript"] -->|REST / JWT| API["Spring Boot 3.4 API"]
  Client -->|WebSocket / STOMP| WS["Arena & Notification Broker"]
  Client -.->|Three.js / WebGL2| GFX["Graphics Engine (src/graphics)"]
  API --> DB["MySQL 8 (dev: H2 MySQL mode)"]
  API --> Cache["Redis 7 ZSET/Queues (dev: in-memory)"]
  API --> Exec["ExecutionService"]
  Exec -->|prod| Judge0["Judge0 CE Sandbox"]
  Exec -->|dev fallback| Local["Isolated Temp-Dir Runner"]
  WS --> Cache
  WS --> DB
```

## 2. Backend Module Layout (`com.codearena`)
- `auth` — JWT generation/validation, refresh token rotation, BCrypt hashing, `SecurityConfig`
- `user` — `User`, `UserProfile`, `Role`, public/private profile DTOs
- `problem` — `Problem`, `Topic`, `TestCase` (`hidden=true` never serialized to client), `SavedProblem`
- `submission` — `Submission`, `SubmissionResult`, Run vs Submit flows, verdict persistence
- `execution` — `ExecutionService` interface, `Judge0ExecutionClient`, `LocalSandboxExecutor`
- `contest` — `Contest`, `ContestParticipant`, `ContestProblem`, `ContestSubmission`, server-side scoring
- `leaderboard` — Redis ZSET backing with DB/in-memory fallback across Global, Weekly, Arena, Friends
- `arena` — STOMP WebSocket config, rating-based matchmaking queue, private room codes, 1v1 duel lifecycle
- `streak` — `DailyActivity`, timezone-aware streak calculation, server-side deduplication
- `achievement` — `Achievement`, `UserAchievement`, XP/level progression rules
- `discussion` — `Discussion`, `Comment`, likes, bookmarks
- `learning` — `LearningPath`, `Lesson`, `UserLearningProgress`
- `notification` — `Notification` persistence + live push
- `friendship` — `Friendship`, `Follow`, user comparison
- `analytics` — Aggregated dashboard KPIs, 365-day heatmap, language & rating series
- `admin` — `ROLE_ADMIN` endpoints for user/problem/contest management & execution health
- `common` — `ApiException`, `GlobalExceptionHandler`, `AuditLog`, pagination helpers

## 3. Core Database ER Summary

```mermaid
erDiagram
  users ||--|| user_profiles : has
  users ||--o{ submissions : submits
  users ||--o{ contest_participants : joins
  users ||--o{ match_participants : competes
  users ||--o{ daily_activity : logs
  users ||--|| streaks : tracks
  users ||--o{ user_achievements : unlocks
  users ||--o{ notifications : receives
  users ||--o{ discussions : authors
  users ||--o{ comments : writes
  problems ||--o{ test_cases : validates
  problems ||--o{ problem_topics : tagged
  topics ||--o{ problem_topics : groups
  problems ||--o{ submissions : targeted
  submissions ||--o{ submission_results : produces
  contests ||--o{ contest_problems : includes
  contests ||--o{ contest_participants : registers
  matches ||--o{ match_participants : hosts
  learning_paths ||--o{ lessons : contains
```

## 4. REST API Contract (`/api/v1`)
- **Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`
- **Dashboard & Analytics:** `GET /analytics/dashboard`, `GET /analytics/heatmap`
- **Problems:** `GET /problems` (search, difficulty, topic, status, sort, page), `GET /problems/{slug}`, `GET /problems/random`, `POST /problems/{id}/bookmark`, `GET /problems/{id}/submissions`
- **Execution:** `POST /submissions/run`, `POST /submissions/submit`, `GET /submissions/{id}`, `GET /submissions/recent`
- **Contests:** `GET /contests`, `GET /contests/{id}`, `POST /contests/{id}/register`, `GET /contests/{id}/standings`, `POST /contests/{id}/submit`
- **Arena:** `POST /arena/rooms`, `POST /arena/rooms/{code}/join`, `POST /arena/matchmaking/join`, `POST /arena/matchmaking/leave`, `GET /arena/matches`, `GET /arena/matches/{id}`, `POST /arena/matches/{id}/submit`
- **Leaderboard:** `GET /leaderboard?scope=global|weekly|arena|friends&page=0`
- **Community & Learn:** `GET/POST /discussions`, `POST /discussions/{id}/comments`, `POST /discussions/{id}/like`, `GET /learn/paths`, `POST /learn/lessons/{id}/complete`
- **Social & Notifications:** `GET /users/{username}`, `POST /users/{username}/follow`, `GET /friends`, `POST /friends/request`, `GET /notifications`, `POST /notifications/{id}/read`, `POST /notifications/read-all`
- **Search:** `GET /search?q=`
- **Admin (`ROLE_ADMIN`):** `GET /admin/overview`, `GET/PATCH /admin/users`, `POST/PUT/DELETE /admin/problems`, `POST/PUT /admin/contests`
- **WebSocket / STOMP (`/ws`):** `/app/arena/{roomCode}/ready`, `/app/arena/{roomCode}/status`, `/topic/arena/{roomCode}`, `/user/queue/notifications`

## 5. Frontend Route Map
- `/` — Landing Page (3D ParticleUniverse hero, live stats preview, featured challenges, podium)
- `/auth/login`, `/auth/register` — Split auth pages with subtle shader backdrop
- `/dashboard` — Personalized KPIs, 365-day heatmap, charts, recent submissions
- `/problems` — Filterable/sortable problem catalog
- `/problems/:slug` — Resizable Monaco coding workspace
- `/contests` — Upcoming/live/past contests + registration + standings drawer
- `/arena` — 1v1 Coding Duel lobby, matchmaking, private rooms & live match workspace
- `/leaderboard` — Podium + sortable standings
- `/discuss` — Community discussions & markdown editor
- `/learn` — Interconnected learning path roadmap
- `/profile`, `/profile/:username` — Public/private profile, achievements & stats
- `/settings` — Theme, editor, accessibility, privacy, and graphics controls
- `/admin` — RBAC-protected admin console

## 6. Design System Summary
- **Light Mode:** `#FFFFFF` surface, `#F5F6FA` canvas, `#17233B` ink, `#E5E7EB` hairline borders
- **Dark Mode:** `#101522` canvas, `#171F30` secondary, `#1D273A` surface, `#27272A` hairline borders
- **Deliberate Accents:** Powder Blue `#B8D8F0` (`#1D4ED8` / `#60A5FA` text contrast), Soft Lavender `#D8CCF4`, Warm Peach `#FFC5A8`
- **Typography:** `Space Grotesk` (headings), `Inter` (UI body), `JetBrains Mono` (`tabular-nums` for code, timers, scores)
