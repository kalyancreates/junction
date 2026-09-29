Junction is a privacy-first, audio-only conversation website.

People enter a temporary nickname, pick a room, talk with up to nine others, optionally send a private message to one person, and leave. There are no accounts, profiles, recordings, or public chat.

## Architecture

```text
Browser (Next.js)
  -> HTTPS POST /api/token
  -> LiveKit JWT (microphone only, one room, 15m ttl)
  -> WebRTC / WSS to LiveKit Cloud
  -> HTTPS GET /api/rooms (occupancy)
  -> HTTPS POST /api/host/* (server-side mute/remove)
```

No database. No E2EE in this MVP. No video. No recording.

## Frozen decisions

- Frontend: Next.js App Router + TypeScript + Tailwind
- Realtime: LiveKit Cloud + livekit-client + @livekit/components-react
- Tokens/admin: livekit-server-sdk on Vercel Route Handlers
- Identity: server-generated `p_<uuid>`
- DMs: `publishData` with `destinationIdentities` and topic `junction.dm`
- Local mute: subscriber `AudioTrack` volume/muted only
- Host: server reads `joined_at`; never grant `roomAdmin` to the browser
- Rooms: campfire, workshop, crossroads, cafe, commons, open-mic (max 10)

Do not add authentication, a database, video, analytics, or LiveKit E2EE without an explicit architecture change.
