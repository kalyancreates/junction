import { NextResponse } from "next/server";
import { allowRequest, clientIp } from "@/lib/rate-limit";
import { getRoom } from "@/lib/rooms";
import { isParticipantIdentity } from "@/lib/identity";
import { MAX_MESSAGE_LENGTH } from "@/types";
import { getJunctionRooms, getLiveKitEnv } from "@/server/livekit";
import { readBearerToken, verifyJoinToken } from "@/server/caller";

type ReportBody = {
  roomId?: string;
  targetIdentity?: string;
  reason?: string;
};

export async function POST(request: Request) {
  if (!allowRequest(`report:${clientIp(request.headers)}`, 5, 60_000)) {
    return NextResponse.json({ error: "Too many reports." }, { status: 429 });
  }

  let body: ReportBody;
  try {
    body = (await request.json()) as ReportBody;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const roomId = body.roomId ?? "";
  const targetIdentity = body.targetIdentity ?? "";
  const reason = (body.reason ?? "").trim();

  if (
    !getRoom(roomId) ||
    !isParticipantIdentity(targetIdentity) ||
    !reason ||
    reason.length > MAX_MESSAGE_LENGTH
  ) {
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

    const participants = await getJunctionRooms().listParticipants(roomId);
    const present = new Set(participants.map((participant) => participant.identity));
    if (!present.has(caller.identity) || !present.has(targetIdentity)) {
      return NextResponse.json({ error: "Participant not in this room." }, { status: 400 });
    }

    const report = {
      type: "junction.report",
      roomId,
      reporterIdentity: caller.identity,
      targetIdentity,
      reason,
      at: new Date().toISOString(),
    };

    console.info(JSON.stringify(report));

    const webhook = process.env.REPORT_WEBHOOK_URL;
    if (webhook) {
      try {
        await fetch(webhook, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(report),
        });
      } catch (error) {
        console.error("report webhook failed", error instanceof Error ? error.message : "unknown");
      }
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("report failed", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Unable to send report." }, { status: 500 });
  }
}
