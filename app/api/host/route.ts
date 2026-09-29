import { NextResponse } from "next/server";
import { allowRequest, clientIp } from "@/lib/rate-limit";
import { getRoom } from "@/lib/rooms";
import { getJunctionRooms } from "@/server/livekit";
import { reconcileHost } from "@/server/host";

export async function GET(request: Request) {
  if (!allowRequest(`host:${clientIp(request.headers)}`, 120, 60_000)) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  const roomId = new URL(request.url).searchParams.get("roomId") ?? "";
  if (!getRoom(roomId)) {
    return NextResponse.json({ error: "Unknown room." }, { status: 400 });
  }

  try {
    const hostIdentity = await reconcileHost(roomId, getJunctionRooms());
    return NextResponse.json({ hostIdentity });
  } catch {
    return NextResponse.json({ hostIdentity: null });
  }
}
