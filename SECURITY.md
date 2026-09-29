# Security

## Secrets

- `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET` are server-only.
- Never expose them via `NEXT_PUBLIC_*` or client bundles.
- `NEXT_PUBLIC_LIVEKIT_URL` is the LiveKit WebSocket URL, not a secret.

## Tokens

Join tokens are minted by `POST /api/token`. Grants are:

- `roomJoin: true` for one allowlisted room
- `canPublish: true`
- `canSubscribe: true`
- `canPublishData: true`
- `canPublishSources: ["microphone"]`

Never include `roomAdmin`, `roomCreate`, or `roomRecord`.

Participant identity is an opaque `p_<uuid>` generated on the server. Nickname is LiveKit `name`. Gender is participant metadata JSON.

## Capacity

LiveKit rooms are created with `maxParticipants: 10`. The token endpoint also rejects joins when occupancy is already 10.

## Host powers

Host mute and remove go through `/api/host/*`. The server recomputes the host from `ParticipantInfo.joined_at` (8 continuous minutes). The browser never receives admin grants or API secrets.

Mute and remove require `Authorization: Bearer <join token>`. The server verifies that token and uses its `sub` as the actor. A client-supplied identity is not accepted. The token must be a microphone join grant for that room.

## Private messages

Messages use LiveKit reliable data packets with `destinationIdentities`. Recipients ignore packets that are not topic `junction.dm`, not addressed to themselves, or not from a current room participant. This is routing isolation, not pairwise encryption.

## Privacy

Junction does not store conversations, profiles, or recordings. LiveKit Cloud processes media in order to route audio. Do not claim that no data leaves the browser.

## Reports

`POST /api/report` logs a structured JSON event and optionally posts to `REPORT_WEBHOOK_URL`. Reports are not persisted in a database. The reporter identity is taken from a verified join token, and both the reporter and the target must currently be in that room.

Join tokens last 15 minutes. `POST /api/token/refresh` issues a new token for the same identity while that participant is still in the room. Send the current join token as `Authorization: Bearer`.
