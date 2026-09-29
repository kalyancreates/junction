import { NextResponse } from "next/server";
import { ROOMS } from "@/lib/rooms";
import { getJunctionRooms } from "@/server/livekit";

export async function GET() {
  try {
    const occupancy = await getJunctionRooms().listOccupancy(ROOMS.map((room) => room.id));
    return NextResponse.json(
      ROOMS.map((room) => ({
        id: room.id,
        name: room.name,
        description: room.description,
        occupancy: occupancy.get(room.id) ?? 0,
        capacity: room.capacity,
      })),
    );
  } catch {
    return NextResponse.json(
      ROOMS.map((room) => ({
        id: room.id,
        name: room.name,
        description: room.description,
        occupancy: 0,
        capacity: room.capacity,
      })),
    );
  }
}
