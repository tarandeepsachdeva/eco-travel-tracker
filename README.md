# 🌱 PCTE Eco-Friendly Travel Tracker

A comprehensive web application for tracking and promoting sustainable transportation at PCTE Group of Institutes, Ludhiana.

## 🎯 Features

### For Students
- 📝 **Travel Logging**: Record eco-friendly trips with distance and transport mode
- 🏆 **Achievements**: Unlock badges for sustainable travel milestones
- 📊 **Personal Dashboard**: Track your distance, CO₂ savings, and streak
- 🎯 **Challenges**: Participate in campus-wide sustainability challenges
- 🥇 **Leaderboards**: Compete with peers by block, department, or campus-wide
- 🔥 **Streak Tracking**: Build consecutive day streaks for consistent eco-travel
- 🔔 **Notifications**: Get notified about achievements and challenge progress

### For Administrators
- 👥 **User Management**: View and manage all registered users
- 🚩 **Content Moderation**: Review and approve/reject flagged travel logs
- 📈 **Analytics Dashboard**: View campus-wide statistics and trends
- 🎖️ **Challenge Creation**: Create and manage sustainability challenges
- 📊 **Department Stats**: Track performance by department and block
- 🛡️ **Admin Roles**: Manage admin permissions and access levels

### System Features
- 🔐 **Authentication**: Secure login with Supabase Auth
- 🎨 **Modern UI**: Beautiful, responsive design with TailwindCSS
- 📱 **Mobile-Friendly**: Works seamlessly on all devices
- ⚡ **Real-time Updates**: Live data synchronization
- 🤖 **Automated Tasks**: Daily statistics aggregation via cron jobs

## 🏗️ Tech Stack

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Styling**: TailwindCSS
- **Charts**: Chart.js + react-chartjs-2
- **Icons**: Lucide React
- **Database**: Supabase (PostgreSQL)

### Backend API
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: Supabase with Service Role
- **Security**: Helmet + CORS
- **Logging**: Morgan
- **Scheduling**: node-cron
- **Validation**: Zod

## 📦 Project Structure

```
project/
├── api/                      # Backend API
│   ├── src/
│   │   ├── routes/          # API endpoints
│   │   ├── services/        # Business logic
│   │   ├── lib/             # Supabase client
│   │   └── index.ts         # Server entry
│   ├── package.json
│   └── tsconfig.json
├── src/                      # Frontend React app
│   ├── components/          # React components
│   ├── contexts/            # React contexts
│   ├── lib/                 # Supabase client
│   ├── App.tsx
│   └── main.tsx
├── supabase/
│   └── migrations/          # Database migrations
├── package.json
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- Supabase account and project
- Git

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd "project 2"
```

### 2. Setup Frontend

```bash
# Install frontend dependencies
npm install

# Configure environment variables
# The .env file already exists with your Supabase credentials
```

### 3. Setup Backend API

```bash
# Navigate to API directory
cd api

# Install backend dependencies
npm install

# Configure environment
# Edit api/.env and add your SUPABASE_SERVICE_ROLE_KEY
# Get it from: Supabase Dashboard > Settings > API
```

**Important**: Update `api/.env` with your Supabase Service Role Key:
```env
SUPABASE_SERVICE_ROLE_KEY=your_actual_service_role_key_here
```

### 4. Run Database Migrations

Go to your Supabase Dashboard > SQL Editor and run both migration files:

1. `supabase/migrations/20251029134551_create_eco_travel_schema.sql`
2. `supabase/migrations/20251031043944_add_enhanced_features.sql`

Or use the Supabase CLI:
```bash
supabase db push
```

### 5. Start Development Servers

**Terminal 1 - Frontend:**
```bash
npm run dev
# Opens at http://localhost:5173
```

**Terminal 2 - Backend API:**
```bash
cd api
npm run dev
# Runs at http://localhost:3001
```

## 🏫 PCTE Campus Configuration

### Campus Blocks
- **ET Block**: Engineering & Technology
- **MT Block**: Management & Technology
- **HM Block**: Hotel Management
- **B.Pharma Block**: Bachelor of Pharmacy

### Transport Modes
- 🚶 **Walking**: 0 kg CO₂/km
- 🚴 **Bicycle**: 0 kg CO₂/km
- 🚌 **Bus**: 0.089 kg CO₂/km
- 🚗 **EV**: 0.053 kg CO₂/km
- 👥 **Carpool**: 0.057 kg CO₂/km
- 🚇 **Metro**: 0.041 kg CO₂/km
- 🛺 **E-Rickshaw**: 0.035 kg CO₂/km

*Baseline: Standard car emits 0.171 kg CO₂/km*

## 🏆 Achievement System

### Bronze Tier
- 🌱 **First Step**: Log your first trip (10 pts)
- 🐦 **Early Bird**: Complete 10 trips (25 pts)
- 🎯 **10km Milestone**: Travel 10km (50 pts)
- 🌍 **CO₂ Saver**: Save 5kg CO₂ (50 pts)

### Silver Tier
- ⚔️ **Eco Warrior**: 50 trips (100 pts)
- 🏆 **50km Champion**: 50km traveled (150 pts)
- ♻️ **Carbon Warrior**: Save 25kg CO₂ (150 pts)
- 🚴 **Pedal Power**: 20 bicycle trips (100 pts)
- 🚶 **Walking Champion**: 30 walking trips (80 pts)
- 🔥 **Week Warrior**: 7-day streak (100 pts)

### Gold Tier
- 💯 **100 Club**: 100 trips (250 pts)
- 👑 **100km Legend**: 100km traveled (300 pts)
- 🦸 **Climate Hero**: Save 100kg CO₂ (400 pts)

### Platinum Tier
- ⭐ **Month Master**: 30-day streak (500 pts)

## 📊 Database Schema

### Core Tables
- `profiles` - User profiles with stats
- `travel_logs` - Individual trip records
- `transport_emission_factors` - CO₂ emission data

### Enhanced Tables (NEW)
- `achievements` - Achievement definitions
- `user_achievements` - Unlocked achievements
- `challenges` - Active challenges
- `challenge_participants` - Challenge participation
- `notifications` - User notifications
- `department_stats` - Department aggregates
- `admin_roles` - Admin permissions
- `travel_log_reports` - Flagged logs
- `admin_logs` - Admin action history

## 🔧 Development Scripts

### Frontend
```bash
npm run dev          # Start dev server
npm run build        # Build for production
npm run lint         # Run ESLint
npm run typecheck    # Type checking
```

### Backend
```bash
cd api
npm run dev          # Start with hot reload
npm run build        # Build TypeScript
npm start            # Run production build
npm run lint         # Lint code
npm run typecheck    # Type check
```

## 🌐 API Endpoints

See [api/README.md](api/README.md) for complete API documentation.

**Base URL**: `http://localhost:3001/api`

- `/profiles` - User profiles
- `/travel-logs` - Travel records
- `/achievements` - Achievements system
- `/challenges` - Challenge management
- `/leaderboard` - Rankings
- `/analytics` - Statistics
- `/notifications` - User notifications
- `/admin` - Admin operations

## 🔐 Security Notes

- Frontend uses Supabase `anon` key (safe for client)
- Backend uses `service_role` key (server-only, bypasses RLS)
- Row Level Security (RLS) enabled on all tables
- Admin endpoints need proper authentication middleware
- Service role key should NEVER be exposed to frontend

## 📱 Mobile Experience

The app is fully responsive and works great on:
- 📱 Mobile phones
- 📲 Tablets
- 💻 Desktops
- 🖥️ Large screens

## 🎨 Customization

### Branding
Update these files to customize for your institution:
- `index.html` - Page title
- `src/App.tsx` - Institution name and footer
- `api/src/index.ts` - API service name

### Campus Blocks
Modify in:
- `supabase/migrations/*.sql` - Database constraints
- `src/components/ProfileSetup.tsx` - Block options
- `src/lib/supabase.ts` - TypeScript types

## 🤝 Contributing

1. Create a new branch for features
2. Follow TypeScript best practices
3. Test thoroughly before committing
4. Update documentation as needed

## 📄 License

MIT License - feel free to use for your institution!

## 🙏 Acknowledgments

Built for **PCTE Group of Institutes, Ludhiana** to promote sustainable transportation and environmental awareness among students and staff.

---

**Together, let's build a greener campus! 🌱**
