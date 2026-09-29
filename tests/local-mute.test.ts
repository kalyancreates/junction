import { describe, expect, it } from "vitest";
import { toggleLocalMute } from "@/lib/local-mute";

describe("local mute", () => {
  it("toggles only the local mute set and never implies a host API call", () => {
    const first = toggleLocalMute(new Set(), "p_c");
    expect(first.has("p_c")).toBe(true);
    const second = toggleLocalMute(first, "p_c");
    expect(second.has("p_c")).toBe(false);
    expect(first.has("p_c")).toBe(true);
  });
});
