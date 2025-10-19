# Smart Wrestler

Smart Wrestler is a full-stack web application for managing wrestling tournaments, athlete profiles, match schedules, and real-time scoring. It’s built to serve coaches, tournament organizers, athletes, and fans with tools for registration, bracket management, and live updates.

---

## Table of Contents

- [Overview](#overview)
- [Technologies Used](#technologies-used)
- [Features](#features)
- [Folder Structure](#folder-structure)
- [Environment Setup](#environment-setup)
- [Git Branch Strategy](#git-branch-strategy)
- [Deployment Overview](#deployment-overview)
- [Setup Instructions](#setup-instructions)
- [API Endpoints](#api-endpoints)
- [Testing](#testing)
- [API Documentation](#api-documentation)
- [Known Issues / Roadmap](#known-issues--roadmap)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

Smart Wrestler enables full tournament lifecycle management:
- Individual and bulk wrestler registration (via CSV)
- Role-based dashboards (athlete, coach, admin, organizer)
- Bracket creation and live match control
- Real-time push/web/email notifications
- Dynamic scheduling with bracket logic

Built with extensibility in mind for future sports and tournament types.

---

## Technologies Used

- **Frontend**: Next.js (React), Tailwind CSS
- **Backend**: Express, Node.js, Prisma, PostgreSQL
- **Realtime**: Socket.IO
- **Notifications**: Firebase Cloud Messaging (FCM), Web Push, Nodemailer
- **Hosting**: Vercel (frontend), Render (backend)
- **Auth**: JWT-based with role control
- **Docs**: Swagger (via swagger-jsdoc + swagger-ui-express)

---

## Features

- **User Roles**: Athlete, Coach, Admin, Organizer, Super Admin
- **Match Control**: Score updates, time tracking, pin/fall toggles
- **Weigh-In Tracking**: Secure module for admins/workers
- **Coach Tools**: View-only brackets, wrestler notifications
- **Bracket Views**: Live viewer, editable interface, snapshot mode
- **CSV Uploads**: Bulk registration with success/failure reporting
- **Notifications**: Event-triggered messages to users by role

---

## Folder Structure

```plaintext
smart-wrestler/
├── web/                         # Frontend (Next.js)
│   ├── src/                    # App pages, components, lib
│   ├── public/                 # Static assets
│   ├── .env.production.example # Frontend env template
│   └── next.config.ts          # Next.js config
├── server/                      # Backend (Express API)
│   ├── routes/                 # API route definitions
│   ├── controllers/            # Request handlers
│   ├── services/               # Business logic
│   ├── prisma.js               # Prisma client setup
│   ├── .env.production.example # Backend env template
│   └── app.js                  # Express app entry
├── prisma/                     # Schema & migrations
│   └── schema.prisma
├── .gitignore
├── README.md
```

---

## Environment Setup

You’ll need two `.env.production` files (not committed):

- `web/.env.production`:
  ```env
  NEXT_PUBLIC_API_URL=https://smartwrestler-api.onrender.com/api
  NEXT_PUBLIC_SOCKET_URL=wss://smartwrestler-api.onrender.com
  NEXT_PUBLIC_APP_ENV=production
  ```

- `server/.env.production`:
  ```env
  PORT=4000
  DATABASE_URL=postgresql://<user>:<pass>@<host>:5432/smartwrestler
  JWT_SECRET=your_jwt_secret
  EMAIL_SUPPORT_ADDRESS=support@smartwrestler.com
  FIREBASE_API_KEY=your_key
  ```

Templates for these files are included as `.env.production.example`.

---

## Git Branch Strategy

- `main` → Production-ready (stable only)
- `beta` → Testing branch for staging builds
- `dev` → Active development branch (daily work)

No direct pushes to `main` or `beta`. Use feature branches like `feature/match-scoring`.

---

## Deployment Overview

### Frontend (web/)
- Hosted on **Vercel**
- Set environment variables from `.env.production`
- Build command: `npm run build`
- Output dir: `.next`

### Backend (server/)
- Hosted on **Render**
- Start command: `node app.js`
- Supports WebSockets (Socket.IO)
- Environment vars managed via Render dashboard

---

## Setup Instructions

1. **Clone the Repo**
```bash
git clone https://github.com/swilliams23/Smart-Wrestler.git
cd Smart-Wrestler
```

2. **Install Backend**
```bash
cd server
npm install
```

3. **Install Frontend**
```bash
cd ../web
npm install
```

4. **Set Up Database**
```bash
cd ../prisma
npx prisma migrate dev
```

---

## API Endpoints

A detailed Swagger UI is available at `/api-docs` (if enabled).

### Auth
- `POST /auth/register`
- `POST /auth/login`

### Users
- `GET /users/profile`
- `PUT /users/profile`

### Tournaments
- `POST /tournaments`
- `GET /tournaments`

### Matches
- `POST /matches`
- `GET /matches`
- `PUT /matches/:id`
- `PUT /matches/:id/start`

### Bulk Upload
- `POST /bulk-upload/wrestlers` (CSV)

---

## Testing

### Backend:
- Run Jest + Supertest for API routes
```bash
cd server
yarn test
```

### Manual:
- Use Postman or Curl for API testing

---

## API Documentation

Swagger setup is already configured in the backend. To enable:
- Start the server
- Visit `/api-docs` (protected if using auth middleware)

```bash
cd server
npm run start
```

---

## Known Issues / Roadmap

- 🔄 Weigh-in system is being modularized by role (in progress)
- 🔔 Notifications for coaches by wrestler activity are being refined
- 🧪 MVP testing pass by Kyla and Baron is upcoming
- 🧱 Tournament admin role permissions still being validated

---

## Contributing

- Fork the repo
- Create a branch: `feature/your-feature`
- Commit & push with clear messages
- Open a pull request

---

## License

MIT License

