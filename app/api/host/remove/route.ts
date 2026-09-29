import { NextResponse } from "next/server";
import { allowRequest, clientIp } from "@/lib/rate-limit";
import { getRoom } from "@/lib/rooms";
import { isParticipantIdentity } from "@/lib/identity";
import { getJunctionRooms, getLiveKitEnv } from "@/server/livekit";
import { authorizeHostAction, reconcileHost } from "@/server/host";
import { readBearerToken, verifyJoinToken } from "@/server/caller";

type RemoveBody = {
  roomId?: string;
  targetIdentity?: string;
};

export async function POST(request: Request) {
  if (!allowRequest(`host-remove:${clientIp(request.headers)}`, 20, 60_000)) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  let body: RemoveBody;
  try {
    body = (await request.json()) as RemoveBody;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const roomId = body.roomId ?? "";
  const targetIdentity = body.targetIdentity ?? "";

  if (!getRoom(roomId) || !isParticipantIdentity(targetIdentity)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const token = readBearerToken(request);
  if (!token) {
    return NextResponse.json({ error: "Invalid session." }, { status: 401 });
  }

  try {
    const env = getLiveKitEnv();
    const caller = await verifyJoinToken(token, env.apiKey, env.apiSecret);
    if (!caller || caller.roomId !== roomId) {
      return NextResponse.json({ error: "Invalid session." }, { status: 401 });
    }
    if (caller.identity === targetIdentity) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const rooms = getJunctionRooms();
    const hostIdentity = await reconcileHost(roomId, rooms);
    if (!authorizeHostAction(caller.identity, hostIdentity)) {
      return NextResponse.json({ error: "Not the room host." }, { status: 403 });
    }

    const participants = await rooms.listParticipants(roomId);
    if (!participants.some((participant) => participant.identity === targetIdentity)) {
      return NextResponse.json({ error: "Participant not in this room." }, { status: 400 });
    }

    await rooms.removeParticipant(roomId, targetIdentity);
    void reconcileHost(roomId, rooms).catch(() => undefined);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("host remove failed", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Unable to remove participant." }, { status: 500 });
  }
}
