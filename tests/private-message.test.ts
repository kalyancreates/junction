import { describe, expect, it } from "vitest";
import { parseIncomingPrivateMessage } from "@/lib/private-message";
import { DM_TOPIC } from "@/types";

describe("private message isolation", () => {
  const valid = {
    type: "private-message",
    messageId: "m1",
    senderId: "p_sender",
    recipientId: "p_me",
    text: "Hi",
    timestamp: 1,
  };

  it("accepts a well-formed DM addressed to the local participant", () => {
    expect(
      parseIncomingPrivateMessage({
        payload: valid,
        topic: DM_TOPIC,
        senderId: "p_sender",
        localIdentity: "p_me",
        roomIdentities: ["p_sender", "p_me", "p_other"],
      }),
    ).toEqual(valid);
  });

  it("drops packets that are not the DM topic, not addressed to self, or from outside the room", () => {
    expect(
      parseIncomingPrivateMessage({
        payload: valid,
        topic: "chat",
        senderId: "p_sender",
        localIdentity: "p_me",
        roomIdentities: ["p_sender", "p_me"],
      }),
    ).toBeNull();

    expect(
      parseIncomingPrivateMessage({
        payload: { ...valid, recipientId: "p_other" },
        topic: DM_TOPIC,
        senderId: "p_sender",
        localIdentity: "p_me",
        roomIdentities: ["p_sender", "p_me", "p_other"],
      }),
    ).toBeNull();

    expect(
      parseIncomingPrivateMessage({
        payload: valid,
        topic: DM_TOPIC,
        senderId: "p_stranger",
        localIdentity: "p_me",
        roomIdentities: ["p_sender", "p_me"],
      }),
    ).toBeNull();
  });

  it("rejects messages longer than 500 characters", () => {
    expect(
      parseIncomingPrivateMessage({
        payload: { ...valid, text: "a".repeat(501) },
        topic: DM_TOPIC,
        senderId: "p_sender",
        localIdentity: "p_me",
        roomIdentities: ["p_sender", "p_me"],
      }),
    ).toBeNull();
  });
});
