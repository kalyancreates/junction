import {
  DM_TOPIC,
  MAX_MESSAGE_LENGTH,
  type PrivateMessage,
} from "@/types";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function createPrivateMessage(input: {
  senderId: string;
  recipientId: string;
  text: string;
}): PrivateMessage | { error: string } {
  const text = input.text.trim();
  if (!text) {
    return { error: "Message is required." };
  }
  if (text.length > MAX_MESSAGE_LENGTH) {
    return { error: `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.` };
  }
  return {
    type: "private-message",
    messageId: crypto.randomUUID(),
    senderId: input.senderId,
    recipientId: input.recipientId,
    text,
    timestamp: Date.now(),
  };
}

export function encodePrivateMessage(message: PrivateMessage): Uint8Array {
  return encoder.encode(JSON.stringify(message));
}

export function parseIncomingPrivateMessage(input: {
  payload: unknown;
  topic?: string;
  senderId?: string;
  localIdentity: string;
  roomIdentities: Iterable<string>;
}): PrivateMessage | null {
  if (input.topic !== DM_TOPIC) {
    return null;
  }
  if (!input.senderId) {
    return null;
  }
  const room = new Set(input.roomIdentities);
  if (!room.has(input.senderId)) {
    return null;
  }

  const payload = input.payload;
  if (!isPrivateMessage(payload)) {
    return null;
  }
  if (payload.senderId !== input.senderId) {
    return null;
  }
  if (payload.recipientId !== input.localIdentity) {
    return null;
  }
  if (payload.text.length > MAX_MESSAGE_LENGTH) {
    return null;
  }
  return payload;
}

export function decodeDataPacket(data: Uint8Array): unknown {
  try {
    return JSON.parse(decoder.decode(data)) as unknown;
  } catch {
    return null;
  }
}

function isPrivateMessage(value: unknown): value is PrivateMessage {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    candidate.type === "private-message" &&
    typeof candidate.messageId === "string" &&
    typeof candidate.senderId === "string" &&
    typeof candidate.recipientId === "string" &&
    typeof candidate.text === "string" &&
    typeof candidate.timestamp === "number"
  );
}
