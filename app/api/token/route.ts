import { NextResponse } from "next/server";
import { clientIp, allowRequest } from "@/lib/rate-limit";
import { getPublicLiveKitUrl } from "@/lib/livekit";
import { getJunctionRooms, getLiveKitEnv } from "@/server/livekit";
import { issueJoinToken, parseTokenRequest } from "@/server/token";
import { reconcileHost } from "@/server/host";

export async function POST(request: Request) {
  if (!allowRequest(`token:${clientIp(request.headers)}`, 10, 60_000)) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const parsed = parseTokenRequest(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const env = getLiveKitEnv();
    const rooms = getJunctionRooms();
    const result = await issueJoinToken(parsed, {
      apiKey: env.apiKey,
      apiSecret: env.apiSecret,
      livekitUrl: getPublicLiveKitUrl() || env.livekitUrl,
      rooms,
    });

    if (result.status !== 200) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    void reconcileHost(result.roomId, rooms).catch(() => undefined);

    return NextResponse.json({
      token: result.token,
      identity: result.identity,
      livekitUrl: result.livekitUrl,
      roomId: result.roomId,
    });
  } catch (error) {
    console.error("token issue failed", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Unable to issue token." }, { status: 500 });
  }
}
