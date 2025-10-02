# Werewolf Game

A web-based multiplayer Werewolf game built with Next.js and Supabase.

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Supabase
1. Create a Supabase project at [supabase.com](https://supabase.com)
2. Run the SQL migrations in `supabase/migrations/` (see `supabase/README.md` for detailed instructions)
3. Copy `.env.example` to `.env.local`
4. Add your Supabase URL and anon key to `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

📖 **For detailed Supabase setup instructions, see [supabase/README.md](./supabase/README.md)**

### 3. Run Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

## Tech Stack

- **Next.js 14+** (App Router)
- **Supabase** (PostgreSQL + Realtime)
- **shadcn/ui** (Component library)
- **Tailwind CSS** (Styling)
- **TypeScript**

## Project Structure

```
/app                    → Next.js app directory
/components
  /ui                   → shadcn/ui components
  /game                 → Game-specific components
  /moderator            → Moderator panel components
/lib                    → Utility functions & database helpers
  types.ts              → TypeScript type definitions
  database.ts           → Database query functions
  supabase.ts           → Supabase client
/contexts               → React contexts
/hooks                  → Custom hooks
/supabase
  /migrations           → Database SQL migrations
```

## Development Status

✅ **Phase 1: Setup Complete**
- Next.js project initialized
- Supabase configured
- shadcn/ui installed
- Dark mode with red theme configured

✅ **Phase 2: Database Complete**
- All database tables created (5 tables)
- Row Level Security (RLS) policies implemented
- TypeScript types and interfaces defined
- Database helper functions created

✅ **Phase 3: Core Features Complete**
- Room entry and creation system
- Player lobby with ready status
- Moderator control panel with settings
- Role assignment (random distribution)
- Night phase for all roles (Werewolf, Doctor, Detective)
- Day phase with voting
- Win condition checking
- Game end screen

✅ **Phase 4: Real-time & Polish Complete**
- Supabase Realtime subscriptions
- Complete game flow integration
- Phase transitions (lobby → night → day → end)
- Night action and vote resolution
- Win condition checking
- Game reset functionality

⏳ **Phase 5: Testing** (Ready for testing!)
- The game is now fully playable
- Test with real players to verify all features
