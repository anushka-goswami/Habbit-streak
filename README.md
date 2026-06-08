# Habit Streak Maker

A full-stack habit tracker with a React dashboard, Express API, MongoDB storage, OTP verification, task reminders, saved notes, and a handwritten-style canvas notepad.

## Features

- User registration and login with JWT authentication.
- OTP generation, expiry, verification, and optional email delivery.
- User profile storage for name, email, phone, address, and notification settings.
- Daily, weekly, and monthly habit planning.
- Habit completion tracking with streak calculations.
- Reminder notifications for incomplete habits.
- Saved text notes and handwritten canvas task sketches.
- Responsive dashboard UI with profile, metrics, planner, notifications, and note sections.

## Tech Stack

- Frontend: React, Vite, Lucide icons, CSS.
- Backend: Node.js, Express, Mongoose, JWT, bcrypt, node-cron, Nodemailer.
- Database: MongoDB.

## Setup

1. Install dependencies from the project root:

   ```bash
   corepack pnpm install
   ```

2. Create backend environment file:

   ```bash
   copy backend\.env.example backend\.env
   ```

3. Create frontend environment file:

   ```bash
   copy frontend\.env.example frontend\.env
   ```

4. Start MongoDB locally, or set `MONGO_URI` in `backend\.env` to your MongoDB Atlas connection string.

5. Run the app:

   ```bash
   corepack pnpm dev
   ```

6. Open the frontend:

   ```text
   http://localhost:5173
   ```

The backend runs at `http://localhost:5000`. If SMTP settings are empty, OTP codes are printed in the backend terminal for local development.

## API Overview

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/otp/request`
- `POST /api/auth/otp/verify`
- `GET /api/users/me`
- `PATCH /api/users/me`
- `GET /api/habits`
- `POST /api/habits`
- `PATCH /api/habits/:id`
- `POST /api/habits/:id/toggle`
- `DELETE /api/habits/:id`
- `GET /api/notes`
- `POST /api/notes`
- `PATCH /api/notes/:id`
- `DELETE /api/notes/:id`
- `GET /api/notifications`
- `PATCH /api/notifications/read-all`
