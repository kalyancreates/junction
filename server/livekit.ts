import { RoomServiceClient } from "livekit-server-sdk";
import { toLiveKitHttpUrl } from "@/lib/livekit";
import { ROOM_CAPACITY } from "@/lib/rooms";

export type OccupancyRoom = {
  name: string;
  numParticipants: number;
};

export type JunctionRooms = {
  getOccupancy: (roomId: string) => Promise<number>;
  ensureRoom: (roomId: string) => Promise<void>;
  listOccupancy: (roomIds: string[]) => Promise<Map<string, number>>;
  listParticipants: (roomId: string) => Promise<HostParticipant[]>;
  updateRoomMetadata: (roomId: string, metadata: string) => Promise<void>;
  getRoomMetadata: (roomId: string) => Promise<string>;
  mutePublishedTrack: (
    roomId: string,
    identity: string,
    trackSid: string,
    muted: boolean,
  ) => Promise<void>;
  removeParticipant: (roomId: string, identity: string) => Promise<void>;
};

export type HostParticipant = {
  identity: string;
  joinedAt: number;
};

export function getLiveKitEnv(): {
  apiKey: string;
  apiSecret: string;
  livekitUrl: string;
} {
  const apiKey = process.env.LIVEKIT_API_KEY ?? "";
  const apiSecret = process.env.LIVEKIT_API_SECRET ?? "";
  const livekitUrl = process.env.LIVEKIT_URL ?? process.env.NEXT_PUBLIC_LIVEKIT_URL ?? "";
  if (!apiKey || !apiSecret || !livekitUrl) {
    throw new Error("LIVEKIT_API_KEY, LIVEKIT_API_SECRET, and LIVEKIT_URL must be set.");
  }
  return { apiKey, apiSecret, livekitUrl };
}

export function createRoomServiceClient(livekitUrl: string, apiKey: string, apiSecret: string) {
  return new RoomServiceClient(toLiveKitHttpUrl(livekitUrl), apiKey, apiSecret);
}

export function liveKitRooms(client: RoomServiceClient): JunctionRooms {
  return {
    async getOccupancy(roomId) {
      const rooms = await client.listRooms([roomId]);
      return rooms[0]?.numParticipants ?? 0;
    },
    async ensureRoom(roomId) {
      await client.createRoom({
        name: roomId,
        maxParticipants: ROOM_CAPACITY,
        emptyTimeout: 10 * 60,
        departureTimeout: 20,
      });
    },
    async listOccupancy(roomIds) {
      const rooms = await client.listRooms(roomIds);
      const occupancy = new Map<string, number>();
      for (const id of roomIds) {
        occupancy.set(id, 0);
      }
      for (const room of rooms) {
        occupancy.set(room.name, room.numParticipants);
      }
      return occupancy;
    },
    async listParticipants(roomId) {
      try {
        const participants = await client.listParticipants(roomId);
        return participants.map((participant) => ({
          identity: participant.identity,
          joinedAt: Number(participant.joinedAt),
        }));
      } catch {
        return [];
      }
    },
    async updateRoomMetadata(roomId, metadata) {
      await client.updateRoomMetadata(roomId, metadata);
    },
    async getRoomMetadata(roomId) {
      const rooms = await client.listRooms([roomId]);
      return rooms[0]?.metadata ?? "";
    },
    async mutePublishedTrack(roomId, identity, trackSid, muted) {
      await client.mutePublishedTrack(roomId, identity, trackSid, muted);
    },
    async removeParticipant(roomId, identity) {
      await client.removeParticipant(roomId, identity);
    },
  };
}

export function getJunctionRooms(): JunctionRooms {
  const env = getLiveKitEnv();
  return liveKitRooms(createRoomServiceClient(env.livekitUrl, env.apiKey, env.apiSecret));
}
