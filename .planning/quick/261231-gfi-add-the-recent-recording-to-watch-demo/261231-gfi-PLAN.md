---
quick_id: 261231-gfi
slug: add-the-recent-recording-to-watch-demo
status: in-progress
created: 2026-12-31
---

# Quick Task 261231-gfi: Add Recent Recording to Watch Demo

## Objective
Replace the legacy static `syncstream-demo.webp` preview inside the Landing Page "Watch Demo" modal with the recent live end-to-end walkthrough recording (`recording.mp4` covering Landing, Login, Register, Dashboard, Rooms Feed, `#General` Live Chat, and Profile).

## Tasks
1. Copy `recording.mp4` into `frontend/public/syncstream-demo.mp4`.
2. Update `frontend/src/pages/LandingPage.tsx` "Watch Demo" modal to render a responsive HTML5 `<video>` player (`controls`, `autoPlay`, `loop`, `muted`, `playsInline`, `poster="/syncstream-demo.webp"`) with Escape-key and backdrop close support.
3. Validate with `npm run lint`, `npm run build`, `npm run test -- --run`, and live Chrome verification of the modal on `http://localhost:5173/`.
