import { describe, expect, it } from "vitest";
import { AUDIO_CAPTURE_OPTIONS } from "@/lib/audio";

describe("audio capture options", () => {
  it("enables browser echo cancellation, noise suppression, and AGC", () => {
    expect(AUDIO_CAPTURE_OPTIONS).toEqual({
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    });
  });
});
