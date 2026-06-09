# CampusConnect Backend

Express + MongoDB backend for CampusConnect.

## Features

- User registration and login with JWT authentication
- Event listing, event creation, and event registration
- Club listing, club creation, and club membership features
- Real-time club chat using Socket.IO
- Payment proof image upload support for paid events

## Setup

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

The API runs on:

```text
http://localhost:8000
```

## Environment Variables

```text
PORT=8000
MONGO_URI=mongodb://127.0.0.1:27017/campusconnect
JWT_SECRET=replace_with_a_strong_secret
CLIENT_URL=http://localhost:5173
```

## Main Routes

```text
/api/auth
/api/users
/api/events
/api/clubs
```
