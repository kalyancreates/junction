import { HOST_ELIGIBILITY_SECONDS } from "@/types";
import type { HostParticipant, JunctionRooms } from "@/server/livekit";
import { parseHostMetadata, serializeHostMetadata } from "@/lib/host-state";

export { parseHostMetadata, serializeHostMetadata };

export function selectHost(
  participants: HostParticipant[],
  nowSeconds: number,
  currentHostIdentity: string | null,
  eligibilitySeconds = HOST_ELIGIBILITY_SECONDS,
): string | null {
  const eligible = participants
    .filter((participant) => nowSeconds - participant.joinedAt >= eligibilitySeconds)
    .sort((a, b) => a.joinedAt - b.joinedAt || a.identity.localeCompare(b.identity));

  if (
    currentHostIdentity &&
    eligible.some((participant) => participant.identity === currentHostIdentity)
  ) {
    return currentHostIdentity;
  }

  return eligible[0]?.identity ?? null;
}

export function authorizeHostAction(actorIdentity: string, hostIdentity: string | null): boolean {
  return Boolean(hostIdentity) && actorIdentity === hostIdentity;
}

export async function reconcileHost(
  roomId: string,
  rooms: JunctionRooms,
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<string | null> {
  const [participants, metadata] = await Promise.all([
    rooms.listParticipants(roomId),
    rooms.getRoomMetadata(roomId),
  ]);
  const current = parseHostMetadata(metadata).hostIdentity;
  const next = selectHost(participants, nowSeconds, current);
  if (next !== current) {
    await rooms.updateRoomMetadata(roomId, serializeHostMetadata({ hostIdentity: next }));
  }
  return next;
}
