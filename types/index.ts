export const GENDERS = ["male", "female", "unspecified"] as const;
export type Gender = (typeof GENDERS)[number];

export const ROOM_IDS = [
  "campfire",
  "workshop",
  "crossroads",
  "cafe",
  "commons",
  "open-mic",
] as const;
export type RoomId = (typeof ROOM_IDS)[number];

export type RoomDefinition = {
  id: RoomId;
  name: string;
  description: string;
  capacity: number;
};

export type PrivateMessage = {
  type: "private-message";
  messageId: string;
  senderId: string;
  recipientId: string;
  text: string;
  timestamp: number;
};

export const DM_TOPIC = "junction.dm";
export const MAX_MESSAGE_LENGTH = 500;
export const MAX_NICKNAME_LENGTH = 24;
export const HOST_ELIGIBILITY_SECONDS = 480;
export const TOKEN_TTL = "15m";
export const ROOM_CAPACITY = 10;
