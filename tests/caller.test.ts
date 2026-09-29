import { AccessToken } from "livekit-server-sdk";
import { describe, expect, it } from "vitest";
import { tokenExpiresAt } from "@/lib/jwt";
import { parseRoomSession } from "@/lib/session";
import { verifyJoinToken } from "@/server/caller";
import { createJoinToken, refreshJoinToken } from "@/server/token";

const API_KEY = "devkey";
const API_SECRET = "devsecret-devsecret-devsecret-ok";
const IDENTITY = "p_11111111-1111-4111-8111-111111111111";

describe("join token verification", () => {
  it("accepts a microphone join token for its room and identity", async () => {
    const { token } = await createJoinToken({
      apiKey: API_KEY,
      apiSecret: API_SECRET,
      nickname: "Alex",
      gender: "female",
      roomId: "cafe",
      identity: IDENTITY,
    });

    await expect(verifyJoinToken(token, API_KEY, API_SECRET)).resolves.toEqual({
      identity: IDENTITY,
      roomId: "cafe",
      name: "Alex",
      gender: "female",
    });
    expect(tokenExpiresAt(token)).toBeGreaterThan(Date.now());
  });

  it("rejects a bad signature, a missing token, and a roomAdmin grant", async () => {
    const { token } = await createJoinToken({
      apiKey: API_KEY,
      apiSecret: API_SECRET,
      nickname: "Alex",
      gender: "male",
      roomId: "cafe",
      identity: IDENTITY,
    });

    await expect(verifyJoinToken(token, API_KEY, "other-secret-other-secret-ok")).resolves.toBeNull();
    await expect(verifyJoinToken("not-a-token", API_KEY, API_SECRET)).resolves.toBeNull();

    const admin = new AccessToken(API_KEY, API_SECRET, {
      identity: IDENTITY,
      name: "Alex",
      metadata: JSON.stringify({ gender: "male" }),
      ttl: "15m",
    });
    admin.addGrant({ roomJoin: true, room: "cafe", roomAdmin: true });
    await expect(verifyJoinToken(await admin.toJwt(), API_KEY, API_SECRET)).resolves.toBeNull();
  });
});

describe("token refresh", () => {
  it("reissues the same identity only while that participant is in the room", async () => {
    const { token } = await createJoinToken({
      apiKey: API_KEY,
      apiSecret: API_SECRET,
      nickname: "Alex",
      gender: "unspecified",
      roomId: "commons",
      identity: IDENTITY,
    });

    const present = await refreshJoinToken(token, {
      apiKey: API_KEY,
      apiSecret: API_SECRET,
      livekitUrl: "wss://example.livekit.cloud",
      rooms: {
        listParticipants: async () => [{ identity: IDENTITY, joinedAt: 1 }],
      },
    });
    expect(present.status).toBe(200);
    if (present.status !== 200) {
      return;
    }
    await expect(verifyJoinToken(present.token, API_KEY, API_SECRET)).resolves.toMatchObject({
      identity: IDENTITY,
      roomId: "commons",
    });

    const absent = await refreshJoinToken(token, {
      apiKey: API_KEY,
      apiSecret: API_SECRET,
      livekitUrl: "wss://example.livekit.cloud",
      rooms: { listParticipants: async () => [] },
    });
    expect(absent).toEqual({ status: 403, error: "You are not in this room." });
  });
});

describe("room session parsing", () => {
  it("rejects malformed session storage", () => {
    expect(parseRoomSession("{")).toBeNull();
    expect(parseRoomSession(JSON.stringify({ token: "t" }))).toBeNull();
    expect(
      parseRoomSession(
        JSON.stringify({
          token: "t",
          identity: IDENTITY,
          roomId: "cafe",
          livekitUrl: "wss://example.livekit.cloud",
        }),
      ),
    ).toEqual({
      token: "t",
      identity: IDENTITY,
      roomId: "cafe",
      livekitUrl: "wss://example.livekit.cloud",
    });
  });
});
