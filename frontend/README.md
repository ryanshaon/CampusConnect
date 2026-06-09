# CampusConnect Frontend

React + Vite frontend for CampusConnect.

## Features

- Landing page for campus discovery
- Event browsing and event detail pages
- Event registration flow with payment proof upload support
- Club discovery page
- Club chat interface using Socket.IO
- Terms, privacy, contact, and footer pages

## Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

## Environment Variables

```text
VITE_API_BASE_URL=http://localhost:8000
VITE_STRIPE_PUBLIC_KEY=
```
