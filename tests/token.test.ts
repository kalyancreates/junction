import { describe, expect, it } from "vitest";
import { TokenVerifier, TrackSource } from "livekit-server-sdk";
import { createJoinToken, parseTokenRequest } from "@/server/token";
import { joinTokenGrant } from "@/server/token-grant";

const API_KEY = "devkey";
const API_SECRET = "devsecret-devsecret-devsecret-ok";

describe("token request validation", () => {
  it("accepts a valid nickname, gender, and allowlisted room", () => {
    expect(
      parseTokenRequest({
        nickname: "Kalyan",
        gender: "male",
        roomId: "campfire",
      }),
    ).toEqual({
      nickname: "Kalyan",
      gender: "male",
      roomId: "campfire",
    });
  });

  it("rejects unknown rooms, empty nicknames, and invalid gender", () => {
    expect(parseTokenRequest({ nickname: "Kalyan", gender: "male", roomId: "lounge" })).toEqual({
      error: "Unknown room.",
    });
    expect(parseTokenRequest({ nickname: "  ", gender: "female", roomId: "cafe" })).toEqual({
      error: "Nickname is required.",
    });
    expect(parseTokenRequest({ nickname: "Kalyan", gender: "other", roomId: "cafe" })).toEqual({
      error: "Invalid gender.",
    });
  });
});

describe("join token grants", () => {
  it("is microphone-only and never grants roomAdmin", () => {
    const grant = joinTokenGrant("workshop");
    expect(grant.roomJoin).toBe(true);
    expect(grant.room).toBe("workshop");
    expect(grant.canPublish).toBe(true);
    expect(grant.canSubscribe).toBe(true);
    expect(grant.canPublishData).toBe(true);
    expect(grant.canPublishSources).toEqual([TrackSource.MICROPHONE]);
    expect(grant.roomAdmin).toBeUndefined();
    expect(grant.roomCreate).toBeUndefined();
    expect(grant.roomRecord).toBeUndefined();
  });

  it("mints a JWT whose decoded grant is scoped to one room and microphone", async () => {
    const { token, identity } = await createJoinToken({
      apiKey: API_KEY,
      apiSecret: API_SECRET,
      nickname: "Alex",
      gender: "unspecified",
      roomId: "commons",
      identity: "p_test-id",
    });

    const claims = await new TokenVerifier(API_KEY, API_SECRET).verify(token);
    expect(identity).toBe("p_test-id");
    expect(claims.sub ?? identity).toBeTruthy();
    expect(claims.name).toBe("Alex");
    expect(claims.video?.room).toBe("commons");
    expect(claims.video?.roomJoin).toBe(true);
    expect(claims.video?.canPublishSources).toEqual(["microphone"]);
    expect(claims.video?.roomAdmin).toBeFalsy();
    expect(claims.metadata).toContain("unspecified");
  });
});
