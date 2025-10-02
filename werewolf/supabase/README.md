# Supabase Setup Instructions

## 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign in
2. Click "New Project"
3. Fill in the project details:
   - **Name**: werewolf-game (or any name you prefer)
   - **Database Password**: Choose a strong password
   - **Region**: Choose the closest region to you
4. Click "Create new project" and wait for setup to complete

## 2. Get Your Project Credentials

1. In your Supabase project dashboard, click on the "Settings" icon (gear) in the sidebar
2. Go to "API" section
3. Copy the following values:
   - **Project URL** (under "Project URL")
   - **anon/public key** (under "Project API keys")

## 3. Configure Environment Variables

1. In your project root, create a `.env.local` file
2. Add your credentials:

```
NEXT_PUBLIC_SUPABASE_URL=your-project-url-here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

Replace the placeholder values with your actual credentials from step 2.

## 4. Run Database Migrations

### Option 1: Using Supabase SQL Editor (Recommended for beginners)

1. In your Supabase project dashboard, click on "SQL Editor" in the sidebar
2. Click "New Query"
3. Copy and paste the contents of `migrations/001_initial_schema.sql`
4. Click "Run" to execute the query
5. Repeat for `migrations/002_rls_policies.sql`

### Option 2: Using Supabase CLI

1. Install Supabase CLI:
```bash
npm install -g supabase
```

2. Link your project:
```bash
supabase link --project-ref your-project-ref
```

3. Run migrations:
```bash
supabase db push
```

## 5. Verify Setup

1. In Supabase dashboard, go to "Table Editor"
2. You should see the following tables:
   - rooms
   - players
   - night_actions
   - votes
   - game_log

## 6. Test the Connection

1. Start your Next.js development server:
```bash
npm run dev
```

2. Open your browser's console
3. The app should connect to Supabase without errors

## Database Schema Overview

### Tables Created:
- **rooms** - Game rooms with settings and status
- **players** - Players in each room with roles
- **night_actions** - Night phase actions (werewolf kills, doctor saves, detective investigations)
- **votes** - Day phase voting records
- **game_log** - Complete game event history

### Security:
- Row Level Security (RLS) is enabled on all tables
- Players can only see their own sensitive data
- Moderators have full access to their room's data
- Session-based authentication using custom session IDs

## Troubleshooting

**Issue**: Can't connect to Supabase
- Verify your `.env.local` file exists and has correct values
- Make sure you've restarted the dev server after creating `.env.local`
- Check that your Supabase project is active

**Issue**: Migrations fail
- Make sure you run `001_initial_schema.sql` before `002_rls_policies.sql`
- Check for syntax errors in the SQL editor
- Verify you have sufficient permissions in your Supabase project

**Issue**: RLS policies blocking queries
- Ensure you're setting the session_id correctly in your application
- Check the policy definitions in `002_rls_policies.sql`
