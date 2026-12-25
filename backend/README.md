# SyncStream Backend

This is the Spring Boot backend for SyncStream.

## Requirements
- Java 21+
- Maven 3.9+
- MongoDB 7.0+
- Redis 7.0+

## Setup
1. Ensure MongoDB and Redis are running locally on their default ports (`27017` and `6379`).
2. Run unit and controller tests: `mvn test` (or `mvn clean verify`)
3. Run the application: `mvn spring-boot:run`

## Architecture & Highlights
- **WebSockets / STOMP**: Real-time chat, threads, reactions, polls, collaborative whiteboard, voice lounges, presence, and notifications backed by Redis Pub/Sub.
- **Security & Auth**: Stateless JWT authentication, RFC 6238 TOTP 2FA (`/api/auth/2fa/*`), hashed password reset tokens, RBAC (`PIN_MESSAGES`, `MUTE_USERS`, `READ_ONLY`, `MANAGE_WEBHOOKS`), private room invite codes, and cross-room IDOR checks.
- **MongoDB & GridFS**: Persistent messages (with 10s vanish-mode TTL), rooms, users, and authenticated media uploads (25 MB limit, executable filtering, `X-Content-Type-Options: nosniff`).
