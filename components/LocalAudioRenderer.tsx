"use client";

import { AudioTrack, useTracks } from "@livekit/components-react";
import { isLocalParticipant, Track } from "livekit-client";

export function LocalAudioRenderer({ mutedIdentities }: { mutedIdentities: Set<string> }) {
  const tracks = useTracks([Track.Source.Microphone, Track.Source.Unknown]).filter(
    (ref) => !isLocalParticipant(ref.participant) && ref.publication.kind === Track.Kind.Audio,
  );

  return (
    <div className="hidden">
      {tracks.map((trackRef) => {
        const locallyMuted = mutedIdentities.has(trackRef.participant.identity);
        return (
          <AudioTrack
            key={`${trackRef.participant.identity}-${trackRef.publication.trackSid}`}
            trackRef={trackRef}
            volume={locallyMuted ? 0 : 1}
          />
        );
      })}
    </div>
  );
}
