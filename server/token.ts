import { z } from "zod";
import { AccessToken, RoomConfiguration } from "livekit-server-sdk";
import { createParticipantIdentity } from "@/lib/identity";
import { getRoom, ROOM_CAPACITY } from "@/lib/rooms";
import { GENDERS, MAX_NICKNAME_LENGTH, TOKEN_TTL, type Gender, type RoomId } from "@/types";
import { verifyJoinToken } from "@/server/caller";
import { joinTokenGrant } from "@/server/token-grant";
import type { JunctionRooms } from "@/server/livekit";

export type TokenRequest = {
  nickname: string;
  gender: Gender;
  roomId: RoomId;
};

export type TokenRequestError = {
  error: string;
};

export type IssueTokenSuccess = {
  status: 200;
  token: string;
  identity: string;
  livekitUrl: string;
  roomId: RoomId;
};

export type IssueTokenFailure = {
  status: 400 | 401 | 403 | 409 | 429 | 500;
  error: string;
};

const tokenRequestSchema = z.object({
  nickname: z
    .string()
    .trim()
    .min(1, "Nickname is required.")
    .max(
      MAX_NICKNAME_LENGTH,
      `Nickname must be ${MAX_NICKNAME_LENGTH} characters or fewer.`,
    ),
  gender: z.enum(GENDERS),
  roomId: z.string(),
});

export function parseTokenRequest(body: unknown): TokenRequest | TokenRequestError {
  const parsed = tokenRequestSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path[0];
    if (field === "nickname") {
      return {
        error:
          issue.code === "invalid_type" ? "Nickname is required." : issue.message,
      };
    }
    if (field === "gender") {
      return { error: "Invalid gender." };
    }
    if (field === "roomId") {
      return { error: "Unknown room." };
    }
    return { error: "Invalid request." };
  }
  const room = getRoom(parsed.data.roomId);
  if (!room) {
    return { error: "Unknown room." };
  }
  return {
    nickname: parsed.data.nickname,
    gender: parsed.data.gender,
    roomId: room.id,
  };
}

export async function createJoinToken(input: {
  apiKey: string;
  apiSecret: string;
  nickname: string;
  gender: Gender;
  roomId: RoomId;
  identity?: string;
}): Promise<{ token: string; identity: string }> {
  const identity = input.identity ?? createParticipantIdentity();
  const at = new AccessToken(input.apiKey, input.apiSecret, {
    identity,
    name: input.nickname,
    metadata: JSON.stringify({ gender: input.gender }),
    ttl: TOKEN_TTL,
  });
  at.addGrant(joinTokenGrant(input.roomId));
  at.roomConfig = new RoomConfiguration({
    maxParticipants: ROOM_CAPACITY,
  });
  return { token: await at.toJwt(), identity };
}

export async function issueJoinToken(
  body: unknown,
  deps: {
    apiKey: string;
    apiSecret: string;
    livekitUrl: string;
    rooms: Pick<JunctionRooms, "getOccupancy" | "ensureRoom">;
  },
): Promise<IssueTokenSuccess | IssueTokenFailure> {
  const parsed = parseTokenRequest(body);
  if ("error" in parsed) {
    return { status: 400, error: parsed.error };
  }

  const occupancy = await deps.rooms.getOccupancy(parsed.roomId);
  if (occupancy >= ROOM_CAPACITY) {
    return { status: 409, error: "This room is full." };
  }

  await deps.rooms.ensureRoom(parsed.roomId);
  const { token, identity } = await createJoinToken({
    apiKey: deps.apiKey,
    apiSecret: deps.apiSecret,
    nickname: parsed.nickname,
    gender: parsed.gender,
    roomId: parsed.roomId,
  });

  return {
    status: 200,
    token,
    identity,
    livekitUrl: deps.livekitUrl,
    roomId: parsed.roomId,
  };
}

export async function refreshJoinToken(
  token: string,
  deps: {
    apiKey: string;
    apiSecret: string;
    livekitUrl: string;
    rooms: Pick<JunctionRooms, "listParticipants">;
  },
): Promise<IssueTokenSuccess | IssueTokenFailure> {
  const caller = await verifyJoinToken(token, deps.apiKey, deps.apiSecret);
  if (!caller) {
    return { status: 401, error: "Invalid session." };
  }

  const participants = await deps.rooms.listParticipants(caller.roomId);
  if (!participants.some((participant) => participant.identity === caller.identity)) {
    return { status: 403, error: "You are not in this room." };
  }

  const refreshed = await createJoinToken({
    apiKey: deps.apiKey,
    apiSecret: deps.apiSecret,
    nickname: caller.name,
    gender: caller.gender,
    roomId: caller.roomId,
    identity: caller.identity,
  });

  return {
    status: 200,
    token: refreshed.token,
    identity: refreshed.identity,
    livekitUrl: deps.livekitUrl,
    roomId: caller.roomId,
  };
}
