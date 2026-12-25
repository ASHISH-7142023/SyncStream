<div align="center">
  <img src="frontend/public/logo.png" alt="SyncStream Logo" width="120" />
  <br/>
  <img src="frontend/public/name.png" alt="SyncStream Name" height="60" />
  
  <p><b>A real-time, highly scalable, and secure team communication platform.</b></p>

  <p align="center">
    <a href="https://github.com/ASHISH-7142023/SyncStream/stargazers"><img src="https://img.shields.io/github/stars/ASHISH-7142023/SyncStream?style=for-the-badge&color=f59e0b" alt="Stars Badge"/></a>
    <a href="https://github.com/ASHISH-7142023/SyncStream/network/members"><img src="https://img.shields.io/github/forks/ASHISH-7142023/SyncStream?style=for-the-badge&color=3b82f6" alt="Forks Badge"/></a>
    <a href="https://github.com/ASHISH-7142023/SyncStream/pulls"><img src="https://img.shields.io/github/issues-pr/ASHISH-7142023/SyncStream?style=for-the-badge&color=10b981" alt="Pull Requests Badge"/></a>
    <a href="https://github.com/ASHISH-7142023/SyncStream/issues"><img src="https://img.shields.io/github/issues/ASHISH-7142023/SyncStream?style=for-the-badge&color=ef4444" alt="Issues Badge"/></a>
    <a href="https://github.com/ASHISH-7142023/SyncStream/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ASHISH-7142023/SyncStream?style=for-the-badge&color=8b5cf6" alt="License Badge"/></a>
  </p>

  <p align="center">
    <a href="https://skillicons.dev">
      <img src="https://skillicons.dev/icons?i=java,spring,ts,react,tailwind,docker,mongodb,redis,nginx&theme=dark" alt="Languages and Technologies" />
    </a>
  </p>
</div>

---

> ⚡ **SyncStream** is designed for high performance and seamless interaction. It features **real-time messaging**, **end-to-end encryption (E2EE)**, **WebSocket integrations**, and an incredibly intuitive modern UI.

---

## 📑 Table of Contents
- [🚀 Features](#-features)
- [🏰 Core System Architecture](#-core-system-architecture-real-time-messaging)
- [🗺️ User Workflow](#-user-workflow)
- [📂 Project Directory Structure](#-project-directory-structure)
- [⚙️ Installation & Local Development](#-installation--local-development)
- [📦 Production Deployment](#-production-deployment-docker-compose)
- [🔄 CI/CD Workflows](#-cicd-workflows)
- [🔒 Cryptographic Safeguards](#-cryptographic-safeguards--e2ee)
- [📄 License & Plagiarism Policy](#-license--plagiarism-policy)

---

## 🚀 Features

| Feature | Description |
| :--- | :--- |
| 💬 **Real-Time Messaging & Threads** | **STOMP over WebSockets** + **Redis Pub/Sub** with threaded replies, reactions, bookmarks, pinning, unread counts, typing indicators, Jump-to-Latest banner, and **Vanish Mode** (10s server-side TTL + live countdown). |
| 🎙️ **Voice Lounges & P2P Calls** | Discord-style persistent drop-in **Voice Lounges** (`isVoiceChannel`) with live participant avatars and Push-to-Talk, plus **WebRTC** video calls & screen sharing with configurable STUN/TURN ICE relays (`VITE_TURN_*`). |
| 🎨 **Collaborative Tools & Games** | Shared real-time **Whiteboard** canvas, **Polls**, **Tic-Tac-Toe** (PvP & SyncBot AI), integrated **Skribbl.io** (`/skribbl`), and slash commands (`/poll`, `/skribbl`, `/tictactoe`, `/shrug`, `/addemoji`, `/gif`, `/help`). |
| 🔒 **Rooms, RBAC & Moderation** | Public & **Private** (`isPrivate`) rooms with invite-code verification (`/invite/:roomId?invite=...`), custom roles (`PIN_MESSAGES`, `MUTE_USERS`, `READ_ONLY`, `MANAGE_WEBHOOKS`), admin-only mode, Redis slow mode, kick/ban/mute, and cross-room IDOR protection. |
| 🔑 **Auth, TOTP 2FA & Recovery** | Stateless **JWT** auth, RFC 6238 **TOTP 2FA** setup/enforcement, hashed 6-digit password reset (`/api/auth/forgot-password`, `/api/auth/reset-password`), custom avatars, and MongoDB-persisted Listening Rich Presence. |
| 🛡️ **End-to-End Encryption** | Local **WebCrypto API** key wrapping (AES-GCM) and encrypted file/message exchange for Direct Messages so plaintext never leaves trusted peers. |
| 📁 **Hardened Media & Web Push** | Authenticated **MongoDB GridFS** file sharing (`25 MB` max upload, ObjectId checks, executable filtering, `nosniff`, forced download for SVG/HTML) plus optional **VAPID Web Push** notifications. |

---

## 🏰 Core System Architecture (Real-Time Messaging)

SyncStream uses a scalable WebSocket architecture backed by Redis Pub/Sub, allowing instant message delivery across multiple horizontally-scaled Spring Boot nodes.

```mermaid
flowchart TD
    ClientA["User A (Frontend)"] -->|"STOMP Send Message"| Server1["Spring Boot Node 1"]
    ClientB["User B (Frontend)"] -->|"STOMP Subscribe"| Server2["Spring Boot Node 2"]
    
    Server1 -->|"Save to DB"| Mongo[("MongoDB")]
    Server1 -->|"Publish Event"| Redis(("Redis Pub/Sub"))
    
    Redis -->|"Broadcast Event"| Server1
    Redis -->|"Broadcast Event"| Server2
    
    Server1 -->|"STOMP Push"| ClientA
    Server2 -->|"STOMP Push"| ClientB
    
    classDef node fill:#7C3AED,stroke:#4F46E5,color:#fff;
    classDef db fill:#10B981,stroke:#047857,color:#fff;
    classDef redis fill:#E11D48,stroke:#9F1239,color:#fff;
    class Server1,Server2 node;
    class Mongo db;
    class Redis redis;
```

<details>
<summary><b>📹 Click to view: WebRTC Peer-to-Peer Calling Architecture</b></summary>

```mermaid
sequenceDiagram
    participant PeerA as "User A Browser"
    participant Server as "SyncStream Backend"
    participant PeerB as "User B Browser"
    
    Note over PeerA,PeerB: 1. Signaling Phase (Via WebSocket)
    PeerA->>Server: Send WebRTC Offer (SDP)
    Server->>PeerB: Route Offer to User B
    PeerB->>Server: Send WebRTC Answer (SDP)
    Server->>PeerA: Route Answer to User A
    
    PeerA->>Server: Send ICE Candidates (Network Routes)
    Server->>PeerB: Route ICE Candidates
    PeerB->>Server: Send ICE Candidates
    Server->>PeerA: Route ICE Candidates
    
    Note over PeerA,PeerB: 2. Peer-to-Peer Phase (Bypasses Backend)
    PeerA->>PeerB: Direct Encrypted Video/Audio Stream
    PeerB->>PeerA: Direct Encrypted Video/Audio Stream
    PeerA->>PeerB: Screen Sharing Stream
```
</details>

<details>
<summary><b>📁 Click to view: Secure File Sharing (GridFS) Architecture</b></summary>

```mermaid
sequenceDiagram
    participant User as "Client (Browser)"
    participant API as "FileController"
    participant GridFS as "MongoDB GridFS (Chunks)"
    participant DB as "MongoDB (Message Collection)"
    
    %% Upload Phase
    User->>API: POST /api/files/upload (Multipart File)
    API->>GridFS: Stream file in 255KB chunks
    GridFS-->>API: Return unique File ID
    API-->>User: Return Download URL
    
    %% Attach to Message Phase
    User->>DB: Send Message with File URL attached
    
    %% Download Phase
    User->>API: GET /api/files/{id}
    API->>GridFS: Request chunks for File ID
    GridFS-->>API: Stream chunks
    API-->>User: Pipe stream to Browser (Download)
```
</details>

---

## 🗺️ User Workflow

This flowchart maps the user journey and navigation paths throughout the SyncStream frontend application.

```mermaid
graph TD
    %% Core Entry
    Entry(["User Visits http://localhost"]) --> AuthCheck{"Is Authenticated? <br/> (Valid JWT)"}

    %% Authentication Flow
    AuthCheck -->|No| AuthPage["Authentication Page"]
    AuthPage --> Login["Login & Optional 2FA"]
    AuthPage --> Reset["Forgot / Reset Password"]
    AuthPage --> Register["Register Form"]
    
    Register -->|"Derive Encryption Keys"| Login
    Reset -->|"6-Digit Recovery Code"| Login
    Login -->|"Store JWT & Unlock Keys"| Dashboard["Dashboard / Home"]
    
    %% Dashboard Flow
    AuthCheck -->|Yes| Dashboard
    
    Dashboard --> CreateRoom("➕ Create Public / Private Room")
    Dashboard --> JoinRoom("🔗 Join via Room / Invite Link")
    Dashboard --> SelectRoom("💬 Select Room or Voice Lounge")
    Dashboard --> Friends("🤝 Friends & Direct Messages")
    Dashboard --> Profile("👤 Profile, Rich Presence & 2FA")

    %% Room Interactions
    SelectRoom --> RoomChat["Room Chat & Voice Interface"]
    CreateRoom --> RoomChat
    JoinRoom --> RoomChat
    Friends --> RoomChat

    %% Inside the Room
    subgraph Room Activity
        RoomChat --> ConnectWS(("Connect STOMP WebSocket"))
        ConnectWS --> Decrypt["Decrypt DM History & Sync Unreads"]
        RoomChat --> SendMsg["Messages, Threads, Polls & Vanish Mode"]
        RoomChat --> Collab["Whiteboard, WebRTC Call & Skribbl"]
        RoomChat --> UploadFile["Upload Encrypted Media (GridFS)"]
        RoomChat --> ModTools["Roles, Mute / Kick / Ban & Webhooks"]
    end

    %% Profile & Settings
    Profile --> EditProfile["Edit Profile, Listening Presence & TOTP 2FA"]
    Profile --> Logout["Logout & Clear Session"]
    Logout --> AuthPage

    %% Styling
    classDef page fill:#1e293b,stroke:#3b82f6,stroke-width:2px,color:#fff;
    classDef action fill:#334155,stroke:#94a3b8,stroke-width:1px,color:#fff;
    classDef logic fill:#0f172a,stroke:#f59e0b,stroke-width:2px,color:#fff;
    classDef terminal fill:#ef4444,stroke:#7f1d1d,stroke-width:2px,color:#fff;
    classDef connection fill:#059669,stroke:#047857,stroke-width:2px,color:#fff;

    class Dashboard,RoomChat,AuthPage,Profile,Friends page;
    class CreateRoom,JoinRoom,SelectRoom,Login,Reset,Register,SendMsg,Collab,UploadFile,ModTools,EditProfile action;
    class AuthCheck logic;
    class Logout terminal;
    class ConnectWS,Decrypt connection;
```

---

## 📂 Project Directory Structure

```text
├── backend/               # Spring Boot 3.3 (Java 21) server
│   ├── src/main/java/com/syncstream/
│   │   ├── config/        # SecurityConfig, WebSocketConfig, Redis/Mongo setup
│   │   ├── controller/    # REST & STOMP controllers (Auth, Chat, Room, Whiteboard, WebPush, File, Webhook)
│   │   ├── dto/           # API & WebSocket DTOs (RoomDto, UserPresenceDto, WebRtcSignalDto, etc.)
│   │   ├── model/         # MongoDB entities (User, Room, Message, WhiteboardSession, etc.)
│   │   ├── pubsub/        # Redis Pub/Sub publishers & listeners
│   │   ├── repository/    # Spring Data MongoDB repositories
│   │   ├── security/      # JWT provider, TotpService (2FA), WebSocketAuthInterceptor
│   │   └── service/       # RoomService, MessageService, PresenceService, VoiceLoungeService, FileService
│   ├── src/main/resources/# application.yml (MongoDB, Redis, multipart 25MB, actuator health/info)
│   ├── src/test/java/     # JUnit 5 & Spring MockMvc controller/service tests
│   └── pom.xml            # Maven configuration & dependencies
├── frontend/              # React 19 + TypeScript + Vite SPA
│   ├── public/            # Static assets, icons, service-worker.js, demo preview
│   ├── cypress/           # E2E specs (auth, room messaging, voice lounge, collaboration)
│   ├── src/
│   │   ├── components/    # Chat, Whiteboard, VideoCall/VideoGrid, SkribblPanel, Modals, ThreadPanel
│   │   ├── context/       # AuthContext, SocketContext, VoiceLoungeContext, WebRTCContext, Toast/Notifications
│   │   ├── hooks/         # Custom React hooks (useHealthCheck, etc.)
│   │   ├── pages/         # Landing, Login/Register, Dashboard, Rooms, RoomChat, Invite, Friends, Profile, About
│   │   ├── services/      # Axios API client (with JWT interceptor), fileService, cryptoService, pushService
│   │   ├── utils/         # Room, avatar, and Skribbl helper utilities + Vitest specs
│   │   └── vite.config.ts # Vite build & chunk-splitting config + Vitest setup
│   ├── nginx.conf         # Production Nginx reverse proxy (/api & /ws)
│   ├── package.json       # Scripts (dev, lint/oxlint, build, test/vitest, cypress)
│   └── Dockerfile         # Multi-stage frontend Nginx image
├── .github/workflows/     # CI/CD GitHub Actions pipeline (ci.yml)
├── .env.example           # Template for backend, WebRTC TURN, VAPID, and Giphy env vars
├── docker-compose.yml     # Multi-container orchestration (Backend, Frontend, MongoDB, Redis)
└── ARCHITECTURE.md        # Infrastructure & cryptographic architecture notes
```

---

## ⚙️ Installation & Local Development

### Prerequisites
*   Node.js (v20+ / CI uses v22)
*   Java 21+ & Maven 3.9+
*   Docker Desktop (optional, for containerized deployment)
*   MongoDB instance (`localhost:27017` or MongoDB Atlas)
*   Redis instance (`localhost:6379` or Upstash Redis)

### 1. Environment Configuration
Copy `.env.example` or set the corresponding environment variables before launching in production (`SPRING_PROFILES_ACTIVE=prod`):

*   **Backend:** `PORT` (`8080`), `SPRING_DATA_MONGODB_URI`, `SPRING_DATA_REDIS_HOST`, `SPRING_DATA_REDIS_PORT`, `SPRING_DATA_REDIS_PASSWORD`, `JWT_SECRET` (>= 32-byte key in prod), `JWT_EXPIRATION`, `FRONTEND_URL`, plus optional `GIPHY_API_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT`.
*   **Frontend:** `VITE_API_BASE_URL`, `VITE_WS_URL`, and optional WebRTC relay config (`VITE_STUN_URL`, `VITE_TURN_URL`, `VITE_TURN_USERNAME`, `VITE_TURN_CREDENTIAL`).

> [!NOTE]
> For local development against default services (`localhost:27017`, `localhost:6379`, and `http://localhost:5173`), backend defaults work out of the box without custom overrides.

### 2. Running the Backend Server
```bash
cd backend
mvn spring-boot:run
```
*(Run `mvn test` or `mvn clean verify` to execute all 75 backend tests.)*

### 3. Running the Frontend Server
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. For checks, run `npm run lint` (`oxlint`), `npm run test -- --run` (Vitest), and `npm run build` (`tsc -b && vite build`).

---

## 📦 Production Deployment (Docker Compose)

This application is fully containerized and optimized for robust deployment using **Docker Compose** and **Nginx**.

### Nginx Routing Configuration (`frontend/nginx.conf`)
The Nginx configuration serves as the crucial reverse proxy for the entire application stack:
*   Routes `/api/*` and `/ws/*` requests directly to the internal `backend:8080` container over the Docker bridge network.
*   Serves compiled frontend static assets (`dist/`) natively on Port 80.
*   Enforces fallback routing (`try_files $uri /index.html`) to support React client-side SPA routing.

> [!IMPORTANT]
> **Relative API Proxying**
> In production, the frontend dynamically uses relative URLs (`/api/health`) instead of absolute URLs (`http://localhost:8080`). This guarantees that all cross-origin (CORS) limits are completely bypassed since the browser only communicates with the Nginx proxy on Port 80, which seamlessly tunnels traffic to the backend.

### Launching the Stack
1. Ensure Docker Desktop is running.
2. From the root directory, run:
```bash
docker compose up -d --build
```
3. Navigate to `http://localhost` in your browser.

---

## 🔄 CI/CD Workflows

SyncStream uses GitHub Actions for Continuous Integration. The pipeline automatically runs on every push and pull request to the `main` branch.

The workflow ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) consists of two main jobs:
*   **Build Backend**: Sets up Java 21 with MongoDB and Redis service containers, runs `mvn clean verify` (unit & controller integration tests), and builds the `syncstream-backend:latest` Docker image.
*   **Build Frontend**: Sets up Node.js 22, installs dependencies (`npm ci`), runs `npm run lint` (`oxlint`), executes unit tests (`npm run test -- --run` with Vitest), builds the production Vite bundle (`npm run build`), runs Cypress E2E specs against the live dev server, and builds the `syncstream-frontend:latest` Nginx Docker image.

---

## 🔒 Cryptographic Safeguards & E2EE

### 1. End-to-End Encryption (E2EE) Guarantee
To ensure absolute privacy, the backend never sees plaintext messages or private keys. 
* Private keys are generated locally using the `WebCrypto API` and are wrapped (encrypted) symmetrically using AES-GCM derived from the user's password.
* Room keys are symmetric AES keys encrypted individually for every authorized participant's public key.

For complete documentation on the architecture and security model, please refer to [`ARCHITECTURE.md`](ARCHITECTURE.md).

---

## 📄 License & Plagiarism Policy

This project is open-source and released under the **MIT License**, but with strict **anti-plagiarism and attribution** conditions attached. 

While you are free to use, modify, and distribute this codebase, **you must retain the original copyright notice and explicitly attribute the original author (Ashish Ranjan Singh)**. 

> [!WARNING]
> Any attempt to misrepresent this software as your own original creation, strip the attribution, or plagiarize the architecture for academic, personal, or commercial gain is strictly prohibited and constitutes a direct violation of the intellectual property terms outlined in the [`LICENSE`](./LICENSE) file.
