# Junction

Anonymous audio rooms. Pick a room, join, talk, leave.

There are no accounts, profiles, recordings, or public chat. Private messages stay in the current browser session and are not stored.

## Local development

1. Copy `.env.example` to `.env.local`.
2. Create a project at [LiveKit Cloud](https://cloud.livekit.io) (Build plan).
3. Set:

```text
LIVEKIT_API_KEY=...
LIVEKIT_API_SECRET=...
LIVEKIT_URL=wss://<project>.livekit.cloud
NEXT_PUBLIC_LIVEKIT_URL=wss://<project>.livekit.cloud
```

4. Install and run:

```bash
npm install
npm test
npm run dev
```

Open http://localhost:3000. Microphone access requires localhost or HTTPS.

## Production

1. `npm run build`
2. Deploy the Next.js app to Vercel.
3. Set the same LiveKit environment variables in Vercel. Never put `LIVEKIT_API_SECRET` in `NEXT_PUBLIC_*`.
4. Use the Vercel HTTPS URL first. Add a custom domain later if needed.
5. Optional: in LiveKit Cloud, add a webhook to `https://<your-domain>/api/livekit/webhook` for faster host transfer.

Verify with two devices: join the same room, hear each other, send a private message, leave.

## Tests

```bash
npm test
```

## Privacy

We do not store conversations or create permanent user profiles. LiveKit Cloud processes media in order to route realtime audio.
