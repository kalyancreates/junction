import { NextResponse } from "next/server";
import { allowRequest, clientIp } from "@/lib/rate-limit";
import { getPublicLiveKitUrl } from "@/lib/livekit";
import { getJunctionRooms, getLiveKitEnv } from "@/server/livekit";
import { refreshJoinToken } from "@/server/token";
import { readBearerToken } from "@/server/caller";

export async function POST(request: Request) {
  if (!allowRequest(`token-refresh:${clientIp(request.headers)}`, 10, 60_000)) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  const token = readBearerToken(request);
  if (!token) {
    return NextResponse.json({ error: "Invalid session." }, { status: 401 });
  }

  try {
    const env = getLiveKitEnv();
    const result = await refreshJoinToken(token, {
      apiKey: env.apiKey,
      apiSecret: env.apiSecret,
      livekitUrl: getPublicLiveKitUrl() || env.livekitUrl,
      rooms: getJunctionRooms(),
    });

    if (result.status !== 200) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({
      token: result.token,
      identity: result.identity,
      livekitUrl: result.livekitUrl,
      roomId: result.roomId,
    });
  } catch (error) {
    console.error("token refresh failed", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Unable to refresh token." }, { status: 500 });
  }
}
