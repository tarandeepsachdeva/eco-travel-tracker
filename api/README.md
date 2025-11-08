# PCTE Eco Travel Tracker - Backend API

Backend API server for the PCTE Group of Institutes Eco-Friendly Travel Tracker.

## Features

- 🔐 RESTful API with Express + TypeScript
- 🗄️ Supabase integration with admin client
- 🏆 Achievements & gamification system
- 🎯 Challenge management
- 📊 Advanced analytics & leaderboards
- 👨‍💼 Admin moderation tools
- 🔔 Notification system
- ⏰ Scheduled tasks (cron jobs)

## API Endpoints

### Profiles
- `GET /api/profiles/:id` - Get user profile
- `GET /api/profiles/:id/stats` - Get user stats with achievements
- `PUT /api/profiles/:id` - Update profile

### Travel Logs
- `GET /api/travel-logs` - Get all travel logs (with filters)
- `GET /api/travel-logs/:id` - Get single travel log
- `POST /api/travel-logs` - Create new travel log
- `DELETE /api/travel-logs/:id` - Delete travel log

### Achievements
- `GET /api/achievements` - Get all achievements
- `GET /api/achievements/user/:userId` - Get user's achievements
- `GET /api/achievements/leaderboard` - Get achievement leaderboard

### Challenges
- `GET /api/challenges` - Get all active challenges
- `GET /api/challenges/:id` - Get challenge with participants
- `POST /api/challenges` - Create new challenge (admin)
- `POST /api/challenges/:id/join` - Join a challenge
- `GET /api/challenges/:id/leaderboard` - Get challenge leaderboard

### Leaderboard
- `GET /api/leaderboard` - Main leaderboard (distance/CO2/points/streak)
- `GET /api/leaderboard/departments` - Department leaderboard
- `GET /api/leaderboard/blocks` - Campus block leaderboard
- `GET /api/leaderboard/weekly` - Weekly leaderboard

### Analytics
- `GET /api/analytics/campus` - Campus-wide analytics
- `GET /api/analytics/trends` - Trend data over time
- `GET /api/analytics/user/:userId` - User analytics

### Notifications
- `GET /api/notifications/:userId` - Get user notifications
- `PUT /api/notifications/:id/read` - Mark as read
- `PUT /api/notifications/:userId/read-all` - Mark all as read
- `GET /api/notifications/:userId/unread-count` - Get unread count

### Admin
- `GET /api/admin/users` - Get all users
- `GET /api/admin/reports` - Get flagged travel logs
- `POST /api/admin/reports/:id/review` - Review flagged log
- `GET /api/admin/stats` - Get admin dashboard stats
- `POST /api/admin/grant-role` - Grant admin role

## Setup

### 1. Install Dependencies

```bash
cd api
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in your Supabase credentials:

```bash
cp .env.example .env
```

**Important**: You need to add your `SUPABASE_SERVICE_ROLE_KEY` from the Supabase dashboard:
- Go to https://supabase.com/dashboard
- Select your project
- Go to Settings > API
- Copy the `service_role` key (NOT the `anon` key)

### 3. Run Database Migrations

Apply the new migration to your Supabase database:

```bash
# Using Supabase CLI
supabase db push

# Or manually run the SQL files in Supabase SQL Editor:
# - supabase/migrations/20251029134551_create_eco_travel_schema.sql
# - supabase/migrations/20251031043944_add_enhanced_features.sql
```

### 4. Start Development Server

```bash
npm run dev
```

The API will be available at `http://localhost:3001`

### 5. Build for Production

```bash
npm run build
npm start
```

## Scheduled Tasks

The backend runs the following cron jobs:

- **Daily at midnight**: Update department statistics

## Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: Supabase (PostgreSQL)
- **Security**: Helmet, CORS
- **Logging**: Morgan
- **Scheduling**: node-cron
- **Validation**: Zod

## Development

```bash
# Run in development mode with hot reload
npm run dev

# Type check
npm run typecheck

# Lint code
npm run lint

# Build
npm run build
```

## Project Structure

```
api/
├── src/
│   ├── index.ts              # Main server entry
│   ├── lib/
│   │   └── supabase.ts       # Supabase client
│   ├── routes/
│   │   ├── profiles.ts
│   │   ├── travel-logs.ts
│   │   ├── achievements.ts
│   │   ├── challenges.ts
│   │   ├── leaderboard.ts
│   │   ├── analytics.ts
│   │   ├── notifications.ts
│   │   └── admin.ts
│   └── services/
│       └── stats-service.ts  # Statistics aggregation
├── package.json
├── tsconfig.json
└── .env
```

## Notes

- The API uses Supabase's service role key to bypass RLS for admin operations
- All endpoints should eventually be protected with proper authentication middleware
- Admin endpoints should verify admin role before allowing access
- CORS is configured to allow requests from the frontend (localhost:5173 by default)
