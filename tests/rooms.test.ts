import { describe, expect, it } from "vitest";
import { getRoom, ROOM_CAPACITY, ROOMS } from "@/lib/rooms";

describe("rooms config", () => {
  it("defines exactly six rooms with capacity 10", () => {
    expect(ROOMS).toHaveLength(6);
    expect(ROOM_CAPACITY).toBe(10);
    expect(ROOMS.every((room) => room.capacity === 10)).toBe(true);
  });

  it("uses the frozen room ids", () => {
    expect(ROOMS.map((room) => room.id)).toEqual([
      "campfire",
      "workshop",
      "crossroads",
      "cafe",
      "commons",
      "open-mic",
    ]);
  });

  it("returns a room by id and rejects unknown ids", () => {
    expect(getRoom("workshop")?.name).toBe("The Workshop");
    expect(getRoom("unknown")).toBeUndefined();
  });
});
