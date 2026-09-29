import type { Gender } from "@/types";

const JOIN_KEY = "junction.join";
const ROOM_KEY = "junction.room";

export type JoinState = {
  nickname: string;
  gender: Gender;
};

export type RoomSession = {
  token: string;
  identity: string;
  roomId: string;
  livekitUrl: string;
};

export function saveJoinState(state: JoinState): void {
  sessionStorage.setItem(JOIN_KEY, JSON.stringify(state));
}

export function loadJoinState(): JoinState | null {
  const raw = sessionStorage.getItem(JOIN_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as JoinState;
    if (typeof parsed.nickname === "string" && parsed.gender) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveRoomSession(session: RoomSession): void {
  sessionStorage.setItem(ROOM_KEY, JSON.stringify(session));
}

export function parseRoomSession(raw: string): RoomSession | null {
  try {
    const parsed = JSON.parse(raw) as Partial<RoomSession>;
    if (
      typeof parsed.token !== "string" ||
      parsed.token.length === 0 ||
      typeof parsed.identity !== "string" ||
      parsed.identity.length === 0 ||
      typeof parsed.roomId !== "string" ||
      parsed.roomId.length === 0 ||
      typeof parsed.livekitUrl !== "string" ||
      parsed.livekitUrl.length === 0
    ) {
      return null;
    }
    return {
      token: parsed.token,
      identity: parsed.identity,
      roomId: parsed.roomId,
      livekitUrl: parsed.livekitUrl,
    };
  } catch {
    return null;
  }
}

export function loadRoomSession(): RoomSession | null {
  const raw = sessionStorage.getItem(ROOM_KEY);
  if (!raw) {
    return null;
  }
  return parseRoomSession(raw);
}

export function clearRoomSession(): void {
  sessionStorage.removeItem(ROOM_KEY);
}
