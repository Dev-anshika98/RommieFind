# 🏠 RoomieAI — Smart Roommate Finder

A full-stack roommate & flatmate finder platform powered by AI. Find compatible roommates for PGs, flats, and co-living spaces using intelligent matching, an AI chat assistant, smart listing generation, and safety analysis.

---

## ✨ Features

### 🤖 AI-Powered
- **AI Compatibility Matching** — Scores roommate compatibility based on lifestyle, habits, budget, sleep schedule, and preferences using GPT-4
- **AI Chat Assistant** — Floating chatbot that helps users find roommates, answers questions about listings, and guides them through the platform
- **Smart Listing Summary** — Auto-generates compelling listing descriptions from basic inputs (location, rent, amenities)
- **Safety & Trust Analysis** — Flags suspicious listings/profiles and provides trust signals based on AI pattern detection

### 🏠 Core Platform
- **Browse Listings** — Search PGs, flats, and co-living spaces with advanced filters (city, rent range, type, gender preference, amenities)
- **Post a Listing** — Create detailed listings with photos, amenities, rules, and availability
- **User Profiles** — Detailed lifestyle questionnaires for accurate matching
- **AI Matches** — Get ranked list of compatible roommates with match scores and reasons
- **In-App Messaging** — Real-time chat between potential roommates
- **Dashboard** — Manage your listings, view matches, track conversations

---

## 🛠 Tech Stack

| Layer       | Technology                                      |
|-------------|--------------------------------------------------|
| Frontend    | Next.js 14 (App Router), TypeScript, Tailwind CSS |
| Backend     | Node.js, Express, TypeScript                    |
| Database    | PostgreSQL + Prisma ORM                         |
| AI          | OpenAI GPT-4 (via OpenAI SDK)                   |
| Auth        | JWT + bcrypt                                    |
| Real-time   | Socket.io                                       |
| File Upload | Multer + Cloudinary                             |

---

## 📁 Project Structure

```
roommate-finder/
├── backend/                  # Node.js + Express API
│   ├── prisma/
│   │   └── schema.prisma     # Database schema
│   ├── src/
│   │   ├── index.ts          # Entry point + Socket.io
│   │   ├── middleware/
│   │   │   ├── auth.ts       # JWT middleware
│   │   │   └── errorHandler.ts
│   │   ├── routes/
│   │   │   ├── auth.ts       # Login, register, refresh
│   │   │   ├── users.ts      # Profile CRUD
│   │   │   ├── listings.ts   # Listing CRUD + search
│   │   │   ├── messages.ts   # Conversations + messages
│   │   │   └── ai.ts         # All AI endpoints
│   │   ├── services/
│   │   │   └── aiService.ts  # OpenAI integrations
│   │   └── types/
│   │       └── index.ts
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
│
└── frontend/                 # Next.js 14 App
    └── src/
        ├── app/
        │   ├── layout.tsx
        │   ├── page.tsx              # Landing page
        │   ├── auth/login/page.tsx
        │   ├── auth/signup/page.tsx
        │   ├── listings/page.tsx     # Browse listings
        │   ├── listings/[id]/page.tsx
        │   ├── listings/create/page.tsx
        │   ├── profile/setup/page.tsx
        │   ├── matches/page.tsx      # AI matches
        │   ├── messages/page.tsx     # Messaging
        │   └── dashboard/page.tsx
        ├── components/
        │   ├── Navbar.tsx
        │   ├── ListingCard.tsx
        │   ├── AIChatBot.tsx         # Floating AI assistant
        │   ├── CompatibilityScore.tsx
        │   └── SafetyBadge.tsx
        └── lib/
            ├── api.ts                # API client
            └── auth.ts               # Auth helpers
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- OpenAI API Key

### 1. Clone & Install

```bash
git clone <repo-url>
cd roommate-finder

# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install
```

### 2. Configure Environment Variables

**Backend** (`backend/.env`):
```env
DATABASE_URL="postgresql://user:password@localhost:5432/roomieai"
JWT_SECRET="your-super-secret-jwt-key"
JWT_REFRESH_SECRET="your-refresh-secret"
OPENAI_API_KEY="sk-..."
CLOUDINARY_CLOUD_NAME="your-cloud-name"
CLOUDINARY_API_KEY="your-cloudinary-key"
CLOUDINARY_API_SECRET="your-cloudinary-secret"
PORT=5000
CLIENT_URL="http://localhost:3000"
```

**Frontend** (`frontend/.env.local`):
```env
NEXT_PUBLIC_API_URL="http://localhost:5000/api"
NEXT_PUBLIC_SOCKET_URL="http://localhost:5000"
```

### 3. Set Up Database

```bash
cd backend
npx prisma migrate dev --name init
npx prisma db seed   # Optional: seed with demo data
```

### 4. Run the Application

```bash
# Terminal 1 — Backend
cd backend && npm run dev

# Terminal 2 — Frontend
cd frontend && npm run dev
```

App runs at: **http://localhost:3000**
API runs at: **http://localhost:5000**

---

## 🔑 Key API Endpoints

### Auth
- `POST /api/auth/register` — Register new user
- `POST /api/auth/login` — Login
- `POST /api/auth/refresh` — Refresh JWT token

### Listings
- `GET /api/listings` — Browse with filters
- `POST /api/listings` — Create listing
- `GET /api/listings/:id` — Listing detail
- `PUT /api/listings/:id` — Update listing
- `DELETE /api/listings/:id` — Delete listing

### Users
- `GET /api/users/me` — Get current user profile
- `PUT /api/users/profile` — Update lifestyle profile
- `GET /api/users/:id` — View another user's profile

### AI Endpoints
- `POST /api/ai/match` — Get compatibility matches
- `POST /api/ai/chat` — AI chat assistant
- `POST /api/ai/generate-listing` — Generate listing description
- `POST /api/ai/safety-check` — Safety analysis for listing/user

### Messages
- `GET /api/messages/conversations` — Get all conversations
- `GET /api/messages/:conversationId` — Get messages in conversation
- `POST /api/messages` — Send a message

---

## 🎨 Screenshots

> Landing page with AI-powered search, listing cards with compatibility scores, AI chat assistant overlay, and match recommendations dashboard.

---

## 📄 License

MIT License — free to use and modify.
