import { describe, expect, it } from "vitest";
import { ROOMS } from "@/lib/rooms";

describe("room occupancy mapping", () => {
  it("treats a missing LiveKit room as 0 occupants", () => {
    const livekitRooms: { name: string; numParticipants: number }[] = [];
    const occupancy = new Map<string, number>(ROOMS.map((room) => [room.id, 0]));
    for (const room of livekitRooms) {
      occupancy.set(room.name, room.numParticipants);
    }
    expect(occupancy.get("campfire")).toBe(0);
  });
});
