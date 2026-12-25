# SyncStream Frontend

React and Vite-based frontend for SyncStream.

## Requirements
- Node.js 20+
- npm 10+

## Getting Started
1. Install dependencies: `npm install`
2. Start development server: `npm run dev`
3. Lint, test, and build: `npm run lint`, `npm run test -- --run` (Vitest), and `npm run build`

## Features
- Real-time STOMP WebSocket messaging, threads, polls, Tic-Tac-Toe / SyncBot, Skribbl.io, and shared Whiteboard
- Discord-style drop-in Voice Lounges (with Push-to-Talk) and WebRTC video calls with configurable STUN/TURN relays
- Client-side WebCrypto E2EE for DMs, TOTP 2FA login/setup, password recovery, and persisted Listening Rich Presence
- TailwindCSS dark UI with Vite code splitting and Cypress E2E specs
