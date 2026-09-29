import { describe, expect, it, vi } from "vitest";
import { issueJoinToken } from "@/server/token";

describe("token capacity", () => {
  it("rejects a join when the room already has 10 participants", async () => {
    const rooms = {
      getOccupancy: vi.fn(async () => 10),
      ensureRoom: vi.fn(async () => undefined),
    };

    const result = await issueJoinToken(
      {
        nickname: "Sam",
        gender: "female",
        roomId: "campfire",
      },
      {
        apiKey: "devkey",
        apiSecret: "devsecret-devsecret-devsecret-ok",
        livekitUrl: "wss://example.livekit.cloud",
        rooms,
      },
    );

    expect(result).toMatchObject({ status: 409 });
    expect("error" in result && result.error).toMatch(/full/i);
    expect(rooms.ensureRoom).not.toHaveBeenCalled();
  });
});
