import { TokenVerifier } from "livekit-server-sdk";
import { isParticipantIdentity } from "@/lib/identity";
import { getRoom } from "@/lib/rooms";
import { GENDERS, type Gender, type RoomId } from "@/types";

export type VerifiedCaller = {
  identity: string;
  roomId: RoomId;
  name: string;
  gender: Gender;
};

export function readBearerToken(request: Request): string | null {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
  return match?.[1] ?? null;
}

function parseGender(metadata: string | undefined): Gender | null {
  if (!metadata) {
    return null;
  }
  try {
    const parsed = JSON.parse(metadata) as { gender?: unknown };
    if (typeof parsed.gender === "string" && (GENDERS as readonly string[]).includes(parsed.gender)) {
      return parsed.gender as Gender;
    }
  } catch {
    return null;
  }
  return null;
}

export async function verifyJoinToken(
  token: string,
  apiKey: string,
  apiSecret: string,
): Promise<VerifiedCaller | null> {
  try {
    const claims = await new TokenVerifier(apiKey, apiSecret).verify(token);
    const identity = claims.sub ?? "";
    const roomName = claims.video?.room ?? "";
    const name = claims.name?.trim() ?? "";
    const room = getRoom(roomName);
    const gender = parseGender(claims.metadata);
    if (!isParticipantIdentity(identity) || !room || !name || !gender) {
      return null;
    }
    if (!claims.video?.roomJoin || claims.video.roomAdmin) {
      return null;
    }
    return { identity, roomId: room.id, name, gender };
  } catch {
    return null;
  }
}
