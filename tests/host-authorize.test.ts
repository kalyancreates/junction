import { describe, expect, it } from "vitest";
import { authorizeHostAction } from "@/server/host";

describe("host authorization", () => {
  it("rejects mute/remove when the actor is not the current host", () => {
    expect(authorizeHostAction("p_guest", "p_host")).toBe(false);
    expect(authorizeHostAction("p_guest", null)).toBe(false);
  });

  it("allows mute/remove only for the current host", () => {
    expect(authorizeHostAction("p_host", "p_host")).toBe(true);
  });
});
