"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  LiveKitRoom,
  StartAudio,
  useConnectionState,
  useLocalParticipant,
  useParticipants,
  useRoomContext,
  useRoomInfo,
} from "@livekit/components-react";
import {
  ConnectionState,
  DisconnectReason,
  RoomEvent,
  Track,
  type Participant,
} from "livekit-client";
import { useRouter } from "next/navigation";
import { AudioControls } from "@/components/AudioControls";
import { LocalAudioRenderer } from "@/components/LocalAudioRenderer";
import { ParticipantList } from "@/components/ParticipantList";
import { PrivateMessagePanel } from "@/components/PrivateMessagePanel";
import { ReportDialog } from "@/components/ReportDialog";
import { AUDIO_CAPTURE_OPTIONS } from "@/lib/audio";
import { toggleLocalMute } from "@/lib/local-mute";
import {
  createPrivateMessage,
  decodeDataPacket,
  encodePrivateMessage,
  parseIncomingPrivateMessage,
} from "@/lib/private-message";
import { parseHostMetadata } from "@/lib/host-state";
import { tokenExpiresAt } from "@/lib/jwt";
import { getRoom } from "@/lib/rooms";
import { clearRoomSession, loadRoomSession, saveRoomSession } from "@/lib/session";
import { DM_TOPIC, ROOM_CAPACITY, type PrivateMessage } from "@/types";

export function RoomView({
  token,
  serverUrl,
  roomId,
  identity,
}: {
  token: string;
  serverUrl: string;
  roomId: string;
  identity: string;
}) {
  const router = useRouter();
  const room = getRoom(roomId);
  const [removed, setRemoved] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [actionToken, setActionToken] = useState(token);

  useEffect(() => {
    let cancelled = false;
    let timer = 0;

    function schedule(currentToken: string) {
      const expiresAt = tokenExpiresAt(currentToken);
      const delay =
        expiresAt === null ? 8 * 60 * 1000 : Math.max(expiresAt - Date.now() - 3 * 60 * 1000, 5_000);
      timer = window.setTimeout(() => {
        void refresh(currentToken);
      }, delay);
    }

    async function refresh(currentToken: string) {
      const stored = loadRoomSession();
      const bearer = stored?.roomId === roomId ? stored.token : currentToken;
      const response = await fetch("/api/token/refresh", {
        method: "POST",
        headers: { Authorization: `Bearer ${bearer}` },
      });
      if (response.status === 401 || response.status === 403) {
        if (!cancelled) {
          setSessionExpired(true);
        }
        return;
      }
      if (!response.ok) {
        if (!cancelled) {
          schedule(bearer);
        }
        return;
      }
      const payload = (await response.json()) as {
        token?: string;
        identity?: string;
        livekitUrl?: string;
        roomId?: string;
      };
      if (
        !payload.token ||
        payload.identity !== identity ||
        !payload.livekitUrl ||
        payload.roomId !== roomId
      ) {
        if (!cancelled) {
          schedule(bearer);
        }
        return;
      }
      saveRoomSession({
        token: payload.token,
        identity,
        livekitUrl: payload.livekitUrl,
        roomId,
      });
      if (!cancelled) {
        setActionToken(payload.token);
        schedule(payload.token);
      }
    }

    schedule(token);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [identity, roomId, token]);

  if (!room) {
    return <p className="p-8">Unknown room.</p>;
  }

  if (sessionExpired) {
    return (
      <main className="mx-auto flex min-h-full max-w-lg flex-col justify-center gap-4 px-6">
        <h1 className="text-2xl font-semibold">Your session expired.</h1>
        <p className="text-stone-400">Join the room again to keep talking.</p>
        <button
          type="button"
          className="h-11 w-fit rounded-full bg-amber-500 px-5 font-medium text-stone-950"
          onClick={() => {
            clearRoomSession();
            router.replace("/rooms");
          }}
        >
          Back to rooms
        </button>
      </main>
    );
  }

  return (
    <LiveKitRoom
      token={token}
      serverUrl={serverUrl}
      connect
      audio={AUDIO_CAPTURE_OPTIONS}
      video={false}
      onDisconnected={(reason) => {
        if (reason === DisconnectReason.PARTICIPANT_REMOVED) {
          setRemoved(true);
          return;
        }
        clearRoomSession();
        router.replace("/rooms");
      }}
      className="min-h-full"
    >
      {removed ? (
        <main className="mx-auto flex min-h-full max-w-lg flex-col justify-center gap-4 px-6">
          <h1 className="text-2xl font-semibold">You were removed from this room by the room host.</h1>
          <button
            type="button"
            className="h-11 w-fit rounded-full bg-amber-500 px-5 font-medium text-stone-950"
            onClick={() => {
              clearRoomSession();
              router.replace("/rooms");
            }}
          >
            Back to rooms
          </button>
        </main>
      ) : (
        <ConnectedRoom roomId={roomId} roomName={room.name} token={actionToken} />
      )}
    </LiveKitRoom>
  );
}

function ConnectedRoom({
  roomId,
  roomName,
  token,
}: {
  roomId: string;
  roomName: string;
  token: string;
}) {
  const router = useRouter();
  const room = useRoomContext();
  const connection = useConnectionState();
  const participants = useParticipants();
  const participantsRef = useRef(participants);
  useEffect(() => {
    participantsRef.current = participants;
  }, [participants]);
  const { localParticipant } = useLocalParticipant();
  const { metadata } = useRoomInfo();
  const hostIdentity = parseHostMetadata(metadata).hostIdentity;
  const [mutedIdentities, setMutedIdentities] = useState<Set<string>>(new Set());
  const [activeDm, setActiveDm] = useState<string | null>(null);
  const [threads, setThreads] = useState<Record<string, PrivateMessage[]>>({});
  const [reportTarget, setReportTarget] = useState<Participant | null>(null);
  const [micError, setMicError] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    function onData(
      payload: Uint8Array,
      participant?: { identity: string },
      _kind?: unknown,
      topic?: string,
    ) {
      const message = parseIncomingPrivateMessage({
        payload: decodeDataPacket(payload),
        topic,
        senderId: participant?.identity,
        localIdentity: localParticipant.identity,
        roomIdentities: participantsRef.current.map((item) => item.identity),
      });
      if (!message) {
        return;
      }
      setThreads((current) => ({
        ...current,
        [message.senderId]: [...(current[message.senderId] ?? []), message],
      }));
    }
    room.on(RoomEvent.DataReceived, onData);
    return () => {
      room.off(RoomEvent.DataReceived, onData);
    };
  }, [room, localParticipant.identity]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void fetch(`/api/host?roomId=${encodeURIComponent(roomId)}`);
    }, 15_000);
    return () => window.clearInterval(timer);
  }, [roomId]);

  const dmParticipant = useMemo(
    () => participants.find((participant) => participant.identity === activeDm) ?? null,
    [participants, activeDm],
  );

  async function sendDm(text: string) {
    if (!dmParticipant) {
      return;
    }
    const message = createPrivateMessage({
      senderId: localParticipant.identity,
      recipientId: dmParticipant.identity,
      text,
    });
    if ("error" in message) {
      throw new Error(message.error);
    }
    await localParticipant.publishData(new Uint8Array(encodePrivateMessage(message)), {
      reliable: true,
      destinationIdentities: [dmParticipant.identity],
      topic: DM_TOPIC,
    });
    setThreads((current) => ({
      ...current,
      [dmParticipant.identity]: [...(current[dmParticipant.identity] ?? []), message],
    }));
  }

  async function hostMute(participant: Participant) {
    const trackSid = participant.getTrackPublication(Track.Source.Microphone)?.trackSid;
    if (!trackSid) {
      setActionError("That person is not publishing a microphone.");
      return;
    }
    const response = await fetch("/api/host/mute", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        roomId,
        targetIdentity: participant.identity,
        trackSid,
      }),
    });
    if (!response.ok) {
      const payload = (await response.json()) as { error?: string };
      setActionError(payload.error ?? "Could not mute participant.");
    }
  }

  async function hostRemove(participant: Participant) {
    const response = await fetch("/api/host/remove", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        roomId,
        targetIdentity: participant.identity,
      }),
    });
    if (!response.ok) {
      const payload = (await response.json()) as { error?: string };
      setActionError(payload.error ?? "Could not remove participant.");
    }
  }

  return (
    <main className="mx-auto flex min-h-full max-w-2xl flex-col gap-6 px-6 py-10">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{roomName}</h1>
          <p className="text-sm text-stone-400">
            {participants.length}/{ROOM_CAPACITY}
            {connection !== ConnectionState.Connected ? ` · ${connection}` : ""}
          </p>
        </div>
      </header>
      <p className="text-sm text-stone-500">Headphones recommended for the best experience.</p>
      {micError ? (
        <p className="rounded-xl border border-red-900 bg-red-950/40 p-3 text-sm text-red-300">
          Microphone access is required to speak. {micError}
        </p>
      ) : null}
      {actionError ? <p className="text-sm text-red-400">{actionError}</p> : null}
      <MediaFailure onError={setMicError} />
      <LocalAudioRenderer mutedIdentities={mutedIdentities} />
      <ParticipantList
        participants={participants}
        hostIdentity={hostIdentity}
        mutedIdentities={mutedIdentities}
        onAction={(participant, action) => {
          if (action === "local-mute") {
            setMutedIdentities((current) => toggleLocalMute(current, participant.identity));
            return;
          }
          if (action === "message") {
            setActiveDm(participant.identity);
            return;
          }
          if (action === "report") {
            setReportTarget(participant);
            return;
          }
          if (action === "host-mute") {
            void hostMute(participant);
            return;
          }
          void hostRemove(participant);
        }}
      />
      {dmParticipant ? (
        <PrivateMessagePanel
          targetName={dmParticipant.name || "Guest"}
          localIdentity={localParticipant.identity}
          messages={threads[dmParticipant.identity] ?? []}
          onSend={sendDm}
          onClose={() => setActiveDm(null)}
        />
      ) : null}
      {reportTarget ? (
        <ReportDialog
          targetName={reportTarget.name || "Guest"}
          onClose={() => setReportTarget(null)}
          onSubmit={async (reason) => {
            const response = await fetch("/api/report", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                roomId,
                targetIdentity: reportTarget.identity,
                reason,
              }),
            });
            if (!response.ok && response.status !== 204) {
              throw new Error("Could not send report.");
            }
          }}
        />
      ) : null}
      <StartAudio
        label="Click to hear the room"
        className="h-11 w-fit rounded-full bg-amber-500 px-5 font-medium text-stone-950"
      />
      <AudioControls
        onLeave={() => {
          room.disconnect();
          clearRoomSession();
          router.replace("/rooms");
        }}
      />
    </main>
  );
}

function MediaFailure({ onError }: { onError: (message: string) => void }) {
  const room = useRoomContext();
  useEffect(() => {
    const handler = () => {
      onError("Allow microphone access in your browser settings, then rejoin.");
    };
    room.on(RoomEvent.MediaDevicesError, handler);
    return () => {
      room.off(RoomEvent.MediaDevicesError, handler);
    };
  }, [room, onError]);
  return null;
}
