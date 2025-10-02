# Werewolf Game - Project Documentation

## 🎯 Project Overview

A web-based multiplayer Werewolf game built with Next.js and Supabase. The game supports real-time multiplayer gameplay with a moderator-controlled experience. Players join rooms, receive secret roles, and compete through night and day phases until one team wins.

---

## 🎮 Game Rules & Flow

### Player Roles
- **Werewolf**: Kills one player each night
- **Doctor**: Saves one player each night
- **Detective**: Investigates one player each night (learns if they're "Werewolf" or "Townsman")
- **Townsman**: No special abilities

### Win Conditions (Standard Werewolf Rules)
- **Townsmen Win**: All werewolves are eliminated
- **Werewolves Win**: Werewolves equal or outnumber the townsmen

### Game Phases

#### 1. Room Entry
- Player enters room name
- If room doesn't exist, player becomes moderator
- If room exists, player joins as participant

#### 2. Lobby Phase
**Players:**
- Enter username
- Click "Ready" when prepared
- Wait for moderator to start

**Moderator:**
- Configure game settings:
  - Set role distribution (can assign manually or set numbers for random assignment)
  - Toggle first night kill on/off
  - Adjust phase timers
- See all players and their ready status
- Can kick players
- Start game when ready (or force start)

#### 3. Role Assignment
- Moderator can choose to assign roles manually OR let system randomly assign based on set numbers
- Each player receives their secret role
- Moderator sees all role assignments
- Dead players can spectate and see who killed them

#### 4. Night Phase (30 seconds default)

**Werewolves:**
- If multiple werewolves exist, they share the same screen
- Can see each other and coordinate
- Each selects a target
- If they pick the same person: that person is targeted
- If they pick different people: random selection between the two targets

**Doctor:**
- Selects one player to save
- If saved player is werewolf's target: kill is denied

**Detective:**
- Selects one player to investigate
- Receives result: "Werewolf" or "Townsman" (Doctor/Detective/Townsman all show as "Townsman")

**Other Players:**
- See animated loading/waiting screen

**First Night Kill Setting:**
- If disabled: Werewolves cannot kill on first night (they get a notice)
- Doctor and Detective can still use their abilities

**Night Resolution:**
- If doctor saves the werewolf's target: "Nobody died"
- Otherwise: Target player dies

#### 5. Day Phase

**Morning Announcement:**
- "Nobody died last night" OR "[Player] was killed"

**Discussion Period (3 minutes default):**
- Players discuss via voice (NO text chat system)
- Moderator can extend or cut time
- Dead players can spectate but not participate

**Voting:**
- All alive players vote to eliminate someone OR skip
- Votes are hidden until voting ends
- Players can change votes before timer ends
- Majority wins (either kill or skip)
- **If tie**: Revote with +1 minute added to timer
- After voting ends, results are revealed
- If player is eliminated, their role is revealed

#### 6. Game End
- Check win conditions after each day phase
- Display winner screen with all roles revealed
- Show game log
- Moderator can reset/start new game

---

## 🛠 Tech Stack

### Frontend
- **Framework**: Next.js 14+ (App Router)
- **UI Library**: shadcn/ui components
- **Styling**: Tailwind CSS
- **State Management**: React Context + Supabase Realtime

### Backend
- **API**: Next.js API Routes
- **Database**: Supabase (PostgreSQL)
- **Real-time**: Supabase Realtime subscriptions
- **Session**: Browser sessionStorage (for reconnection)

### Design
- **Theme**: Dark mode
- **Color Palette**: Red theme from shadcn (based on provided screenshot)
  - Use shadcn's red color palette throughout
  - Background: Dark slate/zinc
  - Primary accent: Red variants from screenshot
  - Text: White/gray
  - Cards: Dark with subtle borders
- **Code Style**: Simple, clean, and straightforward (university student level)
  - Avoid over-engineering
  - Prefer readability over cleverness
  - Use basic patterns and straightforward logic

---

## 📊 Database Schema

### `rooms` table
```sql
- id (uuid, primary key)
- room_name (text, unique)
- moderator_session_id (text)
- status (enum: 'lobby', 'night', 'day', 'ended')
- current_day (integer, default 0)
- settings (jsonb):
  - first_night_kill_enabled (boolean)
  - night_timer (integer, default 30)
  - day_timer (integer, default 180)
- created_at (timestamp)
```

### `players` table
```sql
- id (uuid, primary key)
- room_id (uuid, foreign key)
- session_id (text, unique per room)
- username (text)
- role (enum: 'werewolf', 'doctor', 'detective', 'townsman', null)
- is_ready (boolean)
- is_alive (boolean)
- is_moderator (boolean)
- death_info (jsonb): { cause: 'werewolf'|'voted', day: number }
- created_at (timestamp)
```

### `night_actions` table
```sql
- id (uuid, primary key)
- room_id (uuid, foreign key)
- day_number (integer)
- werewolf_targets (text[]) // array of player IDs
- doctor_target (text)
- detective_target (text)
- detective_result (text) // 'werewolf' or 'townsman'
- kill_result (text) // player_id or null if saved
- created_at (timestamp)
```

### `votes` table
```sql
- id (uuid, primary key)
- room_id (uuid, foreign key)
- day_number (integer)
- voter_id (uuid, foreign key)
- target_id (uuid, foreign key) // null means skip
- created_at (timestamp)
- unique(room_id, day_number, voter_id)
```

### `game_log` table
```sql
- id (uuid, primary key)
- room_id (uuid, foreign key)
- day_number (integer)
- phase (enum: 'night', 'day')
- message (text)
- metadata (jsonb)
- created_at (timestamp)
```

---

## 🗂 File Structure

```
/app
  layout.tsx                         ✅ Root layout with dark mode
  page.tsx                           ✅ Landing page with Host/Join buttons
  globals.css                        ✅ Global styles with red theme
  /host
    page.tsx                         ✅ Create room page
  /join
    page.tsx                         ✅ Room browser with username entry
  /room/[roomName]
    page.tsx                         ✅ Player lobby & game view
  /moderator/[roomName]
    page.tsx                         ✅ Moderator control panel
  /api
    /room/create/route.ts
    /room/join/route.ts
    /game/start/route.ts
    /actions/night/route.ts
    /actions/vote/route.ts

/components
  /game                              ✅ Directory created
    RoleCard.tsx                     ✅ Role reveal component
    NightPhase.tsx                   ✅ Night phase logic for all roles
    DayPhase.tsx                     ✅ Day discussion & voting
    Timer.tsx                        ✅ Countdown timer
    GameEnd.tsx                      ✅ Game over screen
    /GameLog.tsx
  /moderator                         ✅ Directory created
    /Dashboard.tsx
    /RoleAssignment.tsx
    /Controls.tsx
  /ui                                ✅ Directory created
    button.tsx                       ✅ Button component
    card.tsx                         ✅ Card component
    input.tsx                        ✅ Input component

/lib                                 ✅ Directory created
  supabase.ts                        ✅ Supabase client setup
  utils.ts                           ✅ Utility functions (cn helper)
  types.ts                           ✅ TypeScript types/interfaces
  database.ts                        ✅ Database helper functions
  gameLogic.ts                       ✅ Game logic (win conditions, vote resolution)

/contexts                            ✅ Directory created
  /GameContext.tsx

/hooks                               ✅ Directory created
  /useGameState.ts
  /useRealtimeSubscription.ts

Configuration Files:                 ✅ All created
  package.json
  tsconfig.json
  next.config.js
  tailwind.config.ts
  postcss.config.js
  components.json
  .eslintrc.json
  .gitignore
  .env.example

/supabase                            ✅ Directory created
  /migrations
    001_initial_schema.sql           ✅ Database tables & indexes
    002_rls_policies.sql             ⚠️ DEPRECATED (caused 406 errors)
    002_rls_policies_permissive.sql  ✅ Working RLS policies (USE THIS)
  README.md                          ✅ Setup instructions
```

---

## ✨ Key Features

### Player Features
- Session-based (no account required)
- Reconnection support (via sessionStorage)
- Real-time updates for all game events
- Role-specific interfaces during night phase
- Voice discussion during day phase (no text chat)
- Vote with ability to change before timer ends
- Spectator mode for dead players

### Moderator Features
- See all players and their roles
- View all night actions in real-time
- Pause/resume game
- Adjust timers mid-game
- Extend or cut discussion time
- Kick players from lobby
- Force phase transitions
- End/reset game
- Manual or random role assignment

### Real-time Synchronization (Supabase)
- Player join/leave events
- Ready status updates
- Role assignments
- Night actions
- Voting updates
- Phase transitions
- Timer synchronization

### Reconnection Logic
- Store `session_id` in sessionStorage
- On page load: check for existing session
- If valid session exists: rejoin with same role and state
- If invalid/no session: join as new player

---

## 🎯 Game Logic Details

### Player Requirements
- **Minimum**: 4 players
- **Maximum**: No limit (moderator controls role distribution)
- Moderator does NOT play, only observes and controls

### Role Distribution
- Moderator sets how many of each role
- Can have multiple werewolves (they coordinate together)
- Moderator can assign roles manually to specific players OR let system randomly assign

### Night Phase Mechanics
- All roles act simultaneously (no turns)
- Werewolves with different targets: random pick between them
- Doctor save overrides werewolf kill
- Detective gets immediate feedback
- Timer: 30 seconds (moderator can adjust)

### Day Phase Mechanics
- Discussion timer: 3 minutes (moderator can adjust)
- Players discuss via voice (external voice chat like Discord)
- Voting: majority wins
- Tie handling: automatic revote with +1 minute
- Votes hidden until all submitted or timer ends
- Players can change vote before timer expires

### First Night Kill Setting
- Configurable in lobby before game starts
- If disabled: Only werewolves can't kill; doctor and detective can still act
- Werewolves receive notice: "No first night kill"

---

## 📋 Implementation Checklist

### Phase 1: Setup ✅ COMPLETED
- [x] Initialize Next.js project with App Router
- [x] Set up Supabase project configuration files
- [x] Install shadcn/ui and configure Tailwind
- [x] Configure dark mode with red accent palette
- [x] Create base UI components (Button, Card, Input)
- [x] Set up project directory structure
- [x] Install all dependencies
- [x] Test development server

### Phase 2: Database ✅ COMPLETED
- [x] Create all database tables (SQL migrations)
- [x] Set up Row Level Security (RLS) policies
- [x] Create database types/interfaces (TypeScript)
- [x] Create database helper functions
- [x] Write Supabase setup documentation

### Phase 3: Core Features ✅ COMPLETED
- [x] Room entry and creation system
- [x] Lobby with player list and ready system
- [x] Moderator control panel
- [x] Role assignment (random distribution)
- [x] Night phase logic for all roles (Werewolf, Doctor, Detective, Townsman)
- [x] Day phase with discussion and voting
- [x] Win condition checking (game logic functions)
- [x] End game screen with role reveals

### Phase 4: Real-time & Polish ✅ COMPLETED
- [x] Supabase Realtime subscriptions (room & player updates)
- [x] Session management and reconnection
- [x] Timer synchronization (visual countdown)
- [x] Game log (database logging implemented)
- [x] Moderator advanced controls (kick, phase transitions, game reset)
- [x] Role reveal animations (5-second display)
- [x] Loading states and error handling
- [x] Complete game flow integration (lobby → night → day → game end)
- [x] Phase transition logic with win condition checking
- [x] Night action resolution and player death
- [x] Vote resolution and player elimination

### Phase 5: Testing & Bug Fixes ✅ COMPLETED
- [x] Fixed RLS policies (406 errors) - replaced complex session-based policies with permissive policies
- [x] Fixed URL encoding issue - added decodeURIComponent for room names in URL parameters
- [x] Created new UX flow with Host/Join separation
- [x] Implemented room browser with auto-refresh
- [x] Fixed navigation issues between pages
- [ ] Test with minimum 4 players (pending live testing)
- [ ] Test with multiple werewolves (pending live testing)
- [ ] Test reconnection logic (pending live testing)
- [ ] Test all moderator controls (pending live testing)
- [ ] Test edge cases (ties, saves, etc.) (pending live testing)

---

## 🎨 UI Components Needed

### Shared Components (shadcn/ui based)
- `RoomEntry` - Card for entering room name
- `PlayerList` - Display all players with status indicators
- `RoleCard` - Animated role reveal
- `Timer` - Countdown timer component
- `GameLog` - Sidebar showing game history
- `WinnerScreen` - End game results

### Role-Specific Components
- `WerewolfPanel` - Target selection for werewolves
- `DoctorPanel` - Save selection interface
- `DetectivePanel` - Investigation interface with result display
- `WaitingScreen` - Animated loading for non-active roles

### Moderator Components
- `ModeratorDashboard` - Main control panel
- `RoleAssignment` - Manual role assignment interface
- `GameControls` - Pause, timer adjustment, phase control
- `ActionMonitor` - Real-time view of all player actions

### Voting Components
- `VotingInterface` - Player selection for voting
- `VoteResults` - Display vote outcome

---

## 🔐 Security Considerations

### Row Level Security (RLS)
- Players can only see their own role
- Moderator can see all data for their room
- Players can only vote once per day
- Players can only perform night actions if alive and have that role

### Session Management
- Generate unique session_id per player
- Validate session on reconnection
- Prevent duplicate usernames in same room
- Prevent non-moderator from accessing moderator controls

---

## 📝 Notes

- No authentication/accounts required (session-based only)
- Sessions are temporary and not persisted after browser close
- Moderator is creator of the room
- Room names are unique (case-sensitive or insensitive - to be decided)
- Dead players can spectate and see who killed them
- Game log preserves all events for review
- Minimalist, clean UI with smooth transitions
- Mobile-responsive design (to be considered)
- **NO text chat** - players communicate via external voice chat (Discord, etc.)
- Code should be simple and easy to understand (university student level)
- Prioritize functionality and readability over complex patterns

---

## 🐛 Known Issues & Fixes

### Issue 1: 406 (Not Acceptable) Error - FIXED ✅
**Problem**: Database queries returning 406 errors even though tables existed.

**Root Cause**: Row Level Security (RLS) policies were using `current_setting('app.session_id')` which wasn't being set properly by the application.

**Solution**: Created new permissive RLS policies (`002_rls_policies_permissive.sql`) that use `USING (true) WITH CHECK (true)` for all tables. This is appropriate for a friends-only game where strict security isn't critical.

**Files Changed**:
- Created `supabase/migrations/002_rls_policies_permissive.sql`

### Issue 2: Room Not Found After Creation - FIXED ✅
**Problem**: After creating a room, navigation to moderator panel would fail with "Room not found" or 406 errors.

**Root Cause**: Room names in URLs were encoded (e.g., "Test%20Room") but database queries were searching for the encoded version instead of the actual room name ("Test Room").

**Solution**: Added `decodeURIComponent(roomName)` before querying database in both moderator and player pages.

**Files Changed**:
- `app/moderator/[roomName]/page.tsx` - Added URL decoding on line 76
- `app/room/[roomName]/page.tsx` - Added URL decoding on line 97

### Issue 3: Confusing Landing Page UX - FIXED ✅
**Problem**: Original landing page had a single input field that was confusing - users didn't know if they were creating or joining a room. Also had loading/stuck issues.

**Solution**: Complete UX redesign with separate Host and Join flows. See `UX_IMPROVEMENTS.md` for full details.

**Files Changed**:
- `app/page.tsx` - Redesigned with Host/Join buttons
- Created `app/host/page.tsx` - Room creation page
- Created `app/join/page.tsx` - Room browser with username entry

---

## 🚀 Future Enhancements (Optional)

- Additional roles (Seer, Cupid, Hunter, etc.)
- Room passwords
- Game replay/history
- Statistics and leaderboards (if sessions persist)
- Custom role creation
- Multiple language support

---

## 📞 Project Context

This is a private project for friends - no public deployment or scaling concerns. Focus on functionality, user experience, and smooth real-time gameplay.

**Communication**: Players will use external voice chat (Discord, etc.) for all verbal communication. The web app only handles game mechanics, voting, and visual interfaces.

**Code Quality**: Keep code simple, clean, and easy to understand. Think university student level - straightforward logic, basic patterns, no over-engineering. Prioritize readability and maintainability.
