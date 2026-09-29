import { NextResponse } from "next/server";
import { WebhookReceiver } from "livekit-server-sdk";
import { getRoom } from "@/lib/rooms";
import { getLiveKitEnv, getJunctionRooms } from "@/server/livekit";
import { reconcileHost } from "@/server/host";

export async function POST(request: Request) {
  const env = getLiveKitEnv();
  const receiver = new WebhookReceiver(env.apiKey, env.apiSecret);
  const body = await request.text();
  const auth = request.headers.get("Authorization") ?? "";

  try {
    const event = await receiver.receive(body, auth);
    const roomName = event.room?.name ?? "";
    if (
      getRoom(roomName) &&
      (event.event === "participant_left" || event.event === "participant_joined")
    ) {
      await reconcileHost(roomName, getJunctionRooms());
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid webhook." }, { status: 401 });
  }
}
