import { TrackSource, type VideoGrant } from "livekit-server-sdk";

export function joinTokenGrant(room: string): VideoGrant {
  return {
    room,
    roomJoin: true,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
    canPublishSources: [TrackSource.MICROPHONE],
  };
}
