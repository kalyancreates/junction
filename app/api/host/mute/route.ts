import { NextResponse } from "next/server";
import { allowRequest, clientIp } from "@/lib/rate-limit";
import { getRoom } from "@/lib/rooms";
import { isParticipantIdentity } from "@/lib/identity";
import { getJunctionRooms, getLiveKitEnv } from "@/server/livekit";
import { authorizeHostAction, reconcileHost } from "@/server/host";
import { readBearerToken, verifyJoinToken } from "@/server/caller";

type MuteBody = {
  roomId?: string;
  targetIdentity?: string;
  trackSid?: string;
};

function isTrackSid(value: string): boolean {
  return /^[A-Za-z0-9_]{2,64}$/.test(value);
}

export async function POST(request: Request) {
  if (!allowRequest(`host-mute:${clientIp(request.headers)}`, 30, 60_000)) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  let body: MuteBody;
  try {
    body = (await request.json()) as MuteBody;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const roomId = body.roomId ?? "";
  const targetIdentity = body.targetIdentity ?? "";
  const trackSid = body.trackSid ?? "";

  if (!getRoom(roomId) || !isParticipantIdentity(targetIdentity) || !isTrackSid(trackSid)) {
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

    const rooms = getJunctionRooms();
    const hostIdentity = await reconcileHost(roomId, rooms);
    if (!authorizeHostAction(caller.identity, hostIdentity)) {
      return NextResponse.json({ error: "Not the room host." }, { status: 403 });
    }

    const participants = await rooms.listParticipants(roomId);
    if (!participants.some((participant) => participant.identity === targetIdentity)) {
      return NextResponse.json({ error: "Participant not in this room." }, { status: 400 });
    }

    await rooms.mutePublishedTrack(roomId, targetIdentity, trackSid, true);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("host mute failed", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Unable to mute participant." }, { status: 500 });
  }
}
