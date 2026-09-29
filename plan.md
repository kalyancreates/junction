Yes. That changes the chat requirement to **private room DMs**, not room-wide chat.

For the MVP, I would freeze the product now and make the entire build executable by an AI coding agent in small, verifiable slices.

# Junction — Executable MVP Plan

### Core idea

> **Anonymous, audio-first group rooms. Pick a room, join, talk, privately message individual participants, and leave.**

**10 people maximum per room.**

No accounts. No profiles. No permanent user identity. No recordings. No public chat.

---

# 1. Final feature set

### Entry

* Nickname
* Gender:

  * Male
  * Female
  * Prefer not to say
* Enter platform

### Rooms

Users **choose their own room**.

Example:

| Room              | Purpose                | Users |
| ----------------- | ---------------------- | ----: |
| 🔥 The Campfire   | Casual conversation    |  5/10 |
| 💻 The Workshop   | Tech / AI / developers |  3/10 |
| 🌎 The Crossroads | Worldwide conversation |  7/10 |
| ☕ The Café        | Relaxed conversation   |  2/10 |
| 🎙 The Open Mic   | Open discussion        |  8/10 |
| 🏠 The Commons    | General conversation   |  4/10 |

No automatic matching.

---

# 2. Inside the room

Suppose five people are present:

```text
THE CAMPFIRE — 5/10

🟢 Alex
🟢 Sarah
🟢 Kalyan
🟢 Mike
🟢 Emma

              🎙 Mute microphone
              🚪 Leave
```

Click **Emma**:

```text
Emma

🎙 Speaking
💬 Message
🔇 Mute for me
🚩 Report
```

### Message

You click **Message**.

```text
┌────────────────────────────┐
│ 💬 Emma                    │
├────────────────────────────┤
│                            │
│ You: Hi                    │
│ Emma: Hey!                 │
│                            │
├────────────────────────────┤
│ Write a message...    ➤   │
└────────────────────────────┘
```

**Only you and Emma see this conversation.**

Alex, Sarah and Mike cannot see it.

---

# 3. How private messaging works

We don't need a traditional messaging server/database.

Use **LiveKit's realtime data capabilities**.

LiveKit supports targeted data delivery to specific participants rather than only broadcasting to everyone in the room. Its data APIs include recipient-specific delivery. ([docs.livekit.io](https://docs.livekit.io/transport/data/packets/?utm_source=chatgpt.com))

Conceptually:

```text
Kalyan
   │
   │ "Hi"
   │
   ▼
LiveKit
   │
   │ recipient = Emma
   ▼
Emma
```

Not:

```text
Kalyan
   │
   ▼
Everyone
```

This is exactly what you want.

### Privacy layer

For the private message, enable E2EE for the LiveKit data channel as well. LiveKit supports E2EE for data in addition to audio/video. ([docs.livekit.io](https://docs.livekit.io/transport/encryption/?utm_source=chatgpt.com))

**Important:** We don't persist these messages.

If Emma leaves:

```text
session ends
↓
private conversation disappears
```

No message history.

---

# 4. Final architecture

Keep this architecture deliberately small.

```text
                         INTERNET
                            │
                            ▼
                    ┌───────────────┐
                    │   CLOUDFLARE  │
                    │ DNS / HTTPS   │
                    └───────┬───────┘
                            │
                            ▼
                    ┌───────────────┐
                    │    NEXT.JS    │
                    │   FRONTEND    │
                    └───────┬───────┘
                            │
                            │ HTTPS
                            ▼
                    ┌───────────────┐
                    │ TOKEN SERVER  │
                    │ Node/TS       │
                    └───────┬───────┘
                            │
                            │ token
                            ▼
                    ┌───────────────┐
                    │    LIVEKIT    │
                    │     CLOUD     │
                    └───────┬───────┘
                            │
            ┌───────────────┼───────────────┐
            ▼               ▼               ▼
         ROOM 1           ROOM 2          ROOM 3
         5/10             3/10            8/10
            │               │               │
        audio +         audio +         audio +
        private         private         private
        messages        messages        messages
```

For today's MVP:

**No PostgreSQL.**

**No Redis.**

**No authentication service.**

**No file storage.**

**No analytics.**

This is intentional.

---

# 5. Technology stack

| Component         | Choice                            |
| ----------------- | --------------------------------- |
| Language          | TypeScript                        |
| Frontend          | Next.js                           |
| UI                | Tailwind CSS                      |
| Audio             | LiveKit                           |
| Private messaging | LiveKit targeted data             |
| Encryption        | LiveKit E2EE                      |
| Token server      | Node.js                           |
| API               | Minimal Next.js/Node endpoint     |
| Database          | None                              |
| Cache             | None                              |
| Authentication    | None                              |
| Deployment        | Vercel/Cloudflare + LiveKit Cloud |
| Source control    | GitHub                            |
| Domain            | Your own domain                   |
| AI coding         | GPT-5.6                           |

LiveKit's official React SDK and quickstart already provide the building blocks for joining rooms, publishing microphones and handling participants. ([docs.livekit.io](https://docs.livekit.io/transport/sdk-platforms/react/?utm_source=chatgpt.com))

---

# 6. Repository structure

The coding agent should create:

```text
junction/
│
├── app/
│   ├── page.tsx
│   ├── join/
│   │   └── page.tsx
│   ├── rooms/
│   │   └── page.tsx
│   └── room/
│       └── [roomId]/
│           └── page.tsx
│
├── components/
│   ├── JoinForm.tsx
│   ├── RoomCard.tsx
│   ├── RoomList.tsx
│   ├── ParticipantList.tsx
│   ├── ParticipantCard.tsx
│   ├── AudioControls.tsx
│   ├── PrivateMessagePanel.tsx
│   ├── PrivateMessageList.tsx
│   ├── HostControls.tsx
│   └── ReportDialog.tsx
│
├── lib/
│   ├── livekit.ts
│   ├── identity.ts
│   ├── rooms.ts
│   ├── permissions.ts
│   └── encryption.ts
│
├── server/
│   ├── token.ts
│   ├── host.ts
│   └── moderation.ts
│
├── types/
│   └── index.ts
│
├── public/
│
├── .env.example
├── package.json
├── README.md
└── SECURITY.md
```

Don't allow the AI agent to create dozens of unnecessary files.

---

# 7. Identity model

There is **no login**.

When the user enters:

```text
Nickname: Kalyan
Gender: Male
```

the browser generates a random session identity:

```text
participantId = random UUID
```

LiveKit identity becomes something like:

```text
p_8f91c...
```

The public UI shows:

```text
Kalyan
```

The system uses:

```text
p_8f91c...
```

The two should never be confused.

---

# 8. No permanent user database

This is important.

When Kalyan leaves:

```text
Kalyan
   ↓
room exit
   ↓
session ends
```

There is no:

```text
users
accounts
profiles
messages
history
```

database.

The MVP literally has nothing permanent to remember.

---

# 9. Room architecture

Use fixed rooms.

```text
ROOMS = [
  {
    id: "campfire",
    name: "The Campfire",
    description: "Casual conversation",
    capacity: 10
  },
  {
    id: "workshop",
    name: "The Workshop",
    description: "Tech, AI and builders",
    capacity: 10
  },
  {
    id: "crossroads",
    name: "The Crossroads",
    description: "Talk with people worldwide",
    capacity: 10
  }
]
```

Add the remaining rooms later.

Don't allow users to create rooms today.

---

# 10. Room capacity

The server must enforce:

```text
MAX_PARTICIPANTS = 10
```

Not the frontend.

The frontend might display:

```text
9/10
```

but the backend must independently verify capacity before issuing a room token.

This prevents someone bypassing the UI and putting 50 people into a room.

---

# 11. Audio architecture

Use LiveKit's normal room model:

```text
User
 ↓
microphone
 ↓
LiveKit WebRTC
 ↓
room
 ↓
other participants
```

Each participant publishes an audio track.

Everyone subscribes to other participants' audio.

No video tracks are created.

That means:

**camera permission isn't requested.**

This is a significant UX improvement.

---

# 12. Audio quality priorities

The AI coding agent must explicitly optimize for:

### Echo cancellation

Browser WebRTC audio constraints:

```text
echoCancellation: true
noiseSuppression: true
autoGainControl: true
```

### Headphones warning

If users use speakers + microphone, they can create echo.

Show:

> **Headphones recommended for the best experience.**

### Reconnection

If network drops:

```text
Disconnected
      ↓
Reconnecting...
      ↓
Connected
```

Don't throw the user back to the room list unnecessarily.

### Microphone permission

If denied:

```text
Microphone access is required to speak.

[Allow microphone]
```

---

# 13. Private messaging protocol

This needs a strict message format.

Example:

```typescript
type PrivateMessage = {
  type: "private-message";
  messageId: string;
  senderId: string;
  recipientId: string;
  text: string;
  timestamp: number;
};
```

Before sending:

```text
recipientId = Emma's participant identity
```

Then:

```text
sendData(
  encodedMessage,
  {
    reliable: true,
    destinationIdentities: [emmaId]
  }
)
```

The exact SDK API should be taken from the current LiveKit SDK documentation rather than guessed by the coding agent. LiveKit documents recipient-specific data delivery. ([docs.livekit.io](https://docs.livekit.io/reference/client-sdk-js/classes/Room.html?utm_source=chatgpt.com))

---

# 14. Private chat UI

Don't make a global chat box.

Instead:

```text
PARTICIPANTS

Alex
Sarah
Emma  💬
Mike
Kalyan
```

Click Emma:

```text
┌─────────────────────┐
│ Emma            ×   │
├─────────────────────┤
│                     │
│ You: Hi             │
│ Emma: Hey           │
│                     │
├─────────────────────┤
│ Message Emma...  ➤  │
└─────────────────────┘
```

You can have multiple private conversations during the same room session.

But they remain **in-memory only**.

---

# 15. Security rules for private messages

The client should never be able to send arbitrary data to someone outside its current room.

Server validates:

```text
sender is in room
recipient is in same room
recipient is currently connected
```

If not:

```text
reject
```

Also enforce:

```text
maximum message length = 500 characters
```

and basic rate limiting.

For example:

```text
10 messages / 10 seconds
```

per participant.

That prevents basic spam.

---

# 16. Host system

The server maintains:

```text
joinedAt
```

After:

```text
currentTime - joinedAt >= 8 minutes
```

the participant becomes eligible.

The server assigns:

```text
role = "host"
```

Host capabilities:

```text
mute participant
remove participant
report participant
```

The host cannot:

```text
read private messages
see IP addresses
see hidden identity
access server secrets
moderate another room
```

---

# 17. Local mute vs host mute

We need two completely separate actions.

### Personal mute

```text
Kalyan → mute Emma
```

Only Kalyan stops hearing Emma.

### Host mute

```text
Host → mute Emma
```

Emma's microphone is prevented from being heard by other room participants.

This distinction must be explicit in the architecture.

---

# 18. Removal

Host selects:

```text
Emma

[ Mute ]
[ Remove ]
[ Report ]
```

Remove:

```text
server
 ↓
disconnect Emma from room
```

Emma sees:

> **You were removed from this room by the room host.**

She can return to the room list.

---

# 19. E2EE

For your privacy goal, enable LiveKit E2EE.

We need:

```text
Audio → E2EE
Private data → E2EE
```

LiveKit's documentation states that E2EE protects audio/video and data, but key distribution is the application's responsibility. ([docs.livekit.io](https://docs.livekit.io/transport/encryption/?utm_source=chatgpt.com))

For the MVP, the AI agent should implement a **room-session encryption key**, never hard-code it into source control.

The exact key-exchange implementation must be reviewed rather than blindly generated.

---

# 20. What "we own nothing" means technically

The architecture intentionally has:

```text
NO
│
├── user database
├── message database
├── audio recordings
├── video recordings
├── profiles
├── account history
└── permanent identity
```

The service only needs transient realtime state.

However, the infrastructure provider will still necessarily process technical metadata needed to operate the service, such as connection/session information.

So the eventual privacy statement should say:

> **We don't store your conversations or create permanent user profiles.**

Not:

> **We collect absolutely nothing.**

---

# 21. AI coding-agent execution protocol

This is critical.

Don't give the coding model freedom to redesign the architecture.

Give it this sequence:

```text
ARCHITECTURE
     ↓
SLICE 1
     ↓
VERIFY
     ↓
SLICE 2
     ↓
VERIFY
     ↓
SLICE 3
     ↓
VERIFY
...
```

Every agent prompt should include:

### Required

* Read `README.md`
* Read `ARCHITECTURE.md`
* Read `SECURITY.md`
* Do not change architecture
* Do not add dependencies without justification
* Do not add authentication
* Do not add a database
* Do not add video
* Do not add recording
* Don't store messages
* Don't invent LiveKit APIs
* Check current installed SDK types/documentation
* Run tests
* Run TypeScript compiler
* Run lint
* Report changes
* Stop after the assigned slice

---

# 22. Recommended agent roles

You don't need 14 agents for this.

Use **four logical roles**:

### Agent 1 — Architect

Defines:

* contracts
* room model
* security
* data flow

### Agent 2 — Frontend engineer

Builds:

* pages
* components
* UI state

### Agent 3 — Realtime engineer

Builds:

* LiveKit
* audio
* private messaging
* reconnect
* host permissions

### Agent 4 — QA/security engineer

Tests:

* 10 participants
* reconnect
* permissions
* unauthorized moderation
* private-message leakage
* room isolation

You can run these sequentially through your coding environment.

---

# 23. The LLM prompt hierarchy

The **main coding model should not receive only a feature request.**

Give it:

```text
SYSTEM ARCHITECTURE
       ↓
PRODUCT REQUIREMENTS
       ↓
SECURITY REQUIREMENTS
       ↓
CURRENT SLICE
       ↓
ACCEPTANCE TESTS
```

That greatly reduces hallucinated architecture.

---

# 24. Acceptance test for private messaging

This must pass before declaring the feature complete.

### Scenario

Room contains:

```text
A
B
C
D
E
```

A sends:

> Hello D

Expected:

```text
D sees: Hello D
```

Must NOT happen:

```text
B sees it ❌
C sees it ❌
E sees it ❌
Room broadcast ❌
Database copy ❌
```

Then D replies:

> Hi A

Expected:

```text
A sees it
```

Nobody else does.

That's a critical privacy test.

---

# 25. Acceptance test for audio

Five users:

```text
A
B
C
D
E
```

A speaks.

Expected:

```text
B hears A
C hears A
D hears A
E hears A
```

A mutes C locally.

Expected:

```text
A doesn't hear C
B still hears C
D still hears C
E still hears C
```

This is why local mute must be implemented on the subscriber side rather than as a server moderation operation.

---

# 26. Acceptance test for host

At:

```text
7:59
```

No host.

At:

```text
8:00+
```

Eligible user receives host capability.

Host removes participant.

Expected:

```text
participant disconnected
```

Host leaves.

Expected:

```text
host role transferred
```

No browser-side fake host privileges.

---

# 27. Three-hour build order

### 0–20 min

**Project + UI**

### 20–70 min

**LiveKit audio**

This gets the highest time allocation because it's the actual product.

### 70–95 min

**Room selection**

### 95–120 min

**Participant list + local mute**

### 120–145 min

**Private messaging**

### 145–165 min

**8-minute host**

### 165–180 min

**Deployment + five-person real-world test**

If something breaks at 165 minutes, **don't add another feature**.

Fix the audio/realtime problem.

---

# 28. What we should not promise after three hours

We can reasonably aim for:

> **A working 10-person audio-room MVP.**

We cannot honestly guarantee:

> zero bugs under every network condition.

Real WebRTC systems encounter:

* bad Wi-Fi
* restrictive NAT
* browser permission issues
* Bluetooth problems
* mobile backgrounding
* network switching
* packet loss

That's why the first test with your actual people matters more than a theoretical architecture diagram.

---

# 29. The final product

Your MVP becomes:

```text
                         JUNCTION

             Pick a room. Start talking.

       ┌────────────────────────────────┐
       │ 🔥 THE CAMPFIRE          5/10 │
       │ Casual conversation            │
       │                           JOIN │
       └────────────────────────────────┘

       ┌────────────────────────────────┐
       │ 💻 THE WORKSHOP          3/10 │
       │ Tech • AI • Developers         │
       │                           JOIN │
       └────────────────────────────────┘

       ┌────────────────────────────────┐
       │ 🌎 THE CROSSROADS        7/10 │
       │ Talk with people worldwide     │
       │                           JOIN │
       └────────────────────────────────┘
```

Inside:

```text
              THE CAMPFIRE · 5/10

       🟢 Alex
       🟢 Sarah
       🟢 Kalyan ⭐
       🟢 Mike
       🟢 Emma

       Click someone → private message

       🎙 Mute myself       🚪 Leave
```

And:

**No login → no profile → no permanent messages → no recording → no video.**

The only persistent thing initially should be the **website's code and room definitions**. The conversations themselves are transient.

### Final technology decision

**Next.js + TypeScript + Tailwind + LiveKit + LiveKit E2EE + tiny token endpoint + no database.**

That is the smallest architecture that still gives you a real, multi-room, 10-person, audio-first product with **private one-to-one messaging inside group rooms**.
