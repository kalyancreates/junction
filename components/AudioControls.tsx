"use client";

import { TrackToggle } from "@livekit/components-react";
import { Track } from "livekit-client";
import { AUDIO_CAPTURE_OPTIONS } from "@/lib/audio";

export function AudioControls({
  onLeave,
}: {
  onLeave: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <TrackToggle
        source={Track.Source.Microphone}
        captureOptions={AUDIO_CAPTURE_OPTIONS}
        className="h-11 rounded-full border border-stone-700 px-4 text-sm hover:border-amber-500"
      >
        Mute microphone
      </TrackToggle>
      <button
        type="button"
        onClick={onLeave}
        className="h-11 rounded-full border border-stone-700 px-4 text-sm hover:border-red-400"
      >
        Leave
      </button>
    </div>
  );
}
