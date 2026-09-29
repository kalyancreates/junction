import { ROOM_CAPACITY, ROOM_IDS, type RoomDefinition, type RoomId } from "@/types";

export { ROOM_CAPACITY };

export const ROOMS: readonly RoomDefinition[] = [
  {
    id: "campfire",
    name: "The Campfire",
    description: "Casual conversation",
    capacity: ROOM_CAPACITY,
  },
  {
    id: "workshop",
    name: "The Workshop",
    description: "Tech, AI, developers",
    capacity: ROOM_CAPACITY,
  },
  {
    id: "crossroads",
    name: "The Crossroads",
    description: "Worldwide conversation",
    capacity: ROOM_CAPACITY,
  },
  {
    id: "cafe",
    name: "The Café",
    description: "Relaxed conversation",
    capacity: ROOM_CAPACITY,
  },
  {
    id: "commons",
    name: "The Commons",
    description: "General conversation",
    capacity: ROOM_CAPACITY,
  },
  {
    id: "open-mic",
    name: "The Open Mic",
    description: "Free discussion",
    capacity: ROOM_CAPACITY,
  },
] as const;

const roomsById = new Map(ROOMS.map((room) => [room.id, room]));

export function isRoomId(id: string): id is RoomId {
  return (ROOM_IDS as readonly string[]).includes(id);
}

export function getRoom(id: string): RoomDefinition | undefined {
  if (!isRoomId(id)) {
    return undefined;
  }
  return roomsById.get(id);
}
