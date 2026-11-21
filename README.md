# PrepRoom

A virtual study room platform built with Next.js 15, Supabase, and LiveKit.

## Stack

- **Framework**: Next.js 15 (App Router, TypeScript)
- **Database & Auth**: Supabase (PostgreSQL + RLS + Realtime)
- **Voice**: LiveKit (optional per-room voice chat)
- **UI**: Tailwind CSS, Framer Motion, shadcn/ui primitives, Recharts
- **Font**: Manrope

---

## Setup

### 1. Clone & install

```bash
git clone <repo>
cd PrepRoom
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=       # From Supabase > Settings > API
NEXT_PUBLIC_SUPABASE_ANON_KEY=  # From Supabase > Settings > API
SUPABASE_SERVICE_ROLE_KEY=      # From Supabase > Settings > API (keep secret)

LIVEKIT_URL=                    # wss://your-project.livekit.cloud
LIVEKIT_API_KEY=                # From LiveKit dashboard
LIVEKIT_API_SECRET=             # From LiveKit dashboard (keep secret)
NEXT_PUBLIC_LIVEKIT_URL=        # Same as LIVEKIT_URL
NEXT_PUBLIC_APP_URL=            # http://localhost:3000 in dev
```

### 3. Set up Supabase

**Run the migration:**

1. Open Supabase dashboard → SQL Editor
2. Paste contents of `supabase/migrations/001_initial_schema.sql`
3. Click Run

**Enable Realtime:**

In Supabase dashboard → Database → Replication, enable replication for:
- `study_sessions`
- `room_messages`
- `room_members`
- `rooms`

**Configure Auth:**

In Supabase dashboard → Authentication → URL Configuration:
- Site URL: `http://localhost:3000` (dev) or your production URL
- Redirect URLs: add `http://localhost:3000/auth/callback`

For Google OAuth (optional):
- Authentication → Providers → Google → enable and add credentials

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## LiveKit (Optional Voice Chat)

Voice chat is optional and only activates for rooms with mode set to "Voice".

1. Create a free project at [livekit.io](https://livekit.io)
2. Copy the API key, secret, and WebSocket URL into `.env.local`
3. Voice rooms will show a microphone button

If LiveKit credentials are absent, voice rooms show a configuration notice instead of breaking.

---

## Project Structure

```
src/
  app/
    page.tsx                  # Landing page
    auth/                     # Login, signup, callback, forgot password
    onboarding/               # 5-step onboarding flow
    app/                      # Protected app routes
      layout.tsx              # Sidebar + mobile nav
      page.tsx                # Dashboard
      discover/               # Browse & join rooms
      my-rooms/               # Owned & joined rooms
      room/[id]/              # Study room (realtime)
        settings/             # Room management
      progress/               # Analytics (Recharts)
      goals/                  # Study goals CRUD
      profile/                # Profile editor
      settings/               # Account settings
    api/
      livekit/token/          # Secure LiveKit token endpoint
      account/delete/         # Account deletion endpoint
  components/
    layout/                   # AppSidebar, MobileNav
    room/                     # StudyRoom, RoomTimer, RoomChat, RoomPresence, RoomGoals, RoomHeader
    rooms/                    # CreateRoomDialog
    ui/                       # Button, Input, Dialog, Badge, etc.
  lib/
    supabase/
      client.ts               # Browser client
      server.ts               # Server client + admin client
      middleware.ts           # Session refresh middleware
      types.ts                # Full Database types
    utils.ts                  # Helpers, constants
supabase/
  migrations/
    001_initial_schema.sql    # Full schema + RLS policies
```

---

## Deployment

### Vercel (recommended)

1. Push to GitHub
2. Import on [vercel.com](https://vercel.com)
3. Add all env vars from `.env.local`
4. Deploy

### Supabase Edge Functions (alternative)
Not required — all backend logic runs as Next.js API routes.

---

## Security Notes

- **Service role key**: never exposed to the client. Only used in server-side API routes.
- **LiveKit secret**: only used server-side in `/api/livekit/token`. Tokens are generated per-request with validated membership.
- **Account deletion**: validated server-side via `/api/account/delete` using the admin client.
- **Membership validation**: all sensitive actions (sending messages, timer control, role changes) are validated against `room_members` on the server via RLS.
- **Private rooms**: checked server-side before rendering the room page.
