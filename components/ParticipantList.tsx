"use client";

import { useState } from "react";
import { useIsSpeaking, useLocalParticipant } from "@livekit/components-react";
import type { Participant } from "livekit-client";
import { ParticipantMenu } from "@/components/ParticipantMenu";

function genderFromMetadata(metadata?: string): string | null {
  if (!metadata) {
    return null;
  }
  try {
    const parsed = JSON.parse(metadata) as { gender?: string };
    if (parsed.gender === "male") return "Male";
    if (parsed.gender === "female") return "Female";
    return null;
  } catch {
    return null;
  }
}

function ParticipantRow({
  participant,
  isHost,
  localIsHost,
  locallyMuted,
  onSelect,
}: {
  participant: Participant;
  isHost: boolean;
  localIsHost: boolean;
  locallyMuted: boolean;
  onSelect: (action: "message" | "local-mute" | "report" | "host-mute" | "remove") => void;
}) {
  const speaking = useIsSpeaking(participant);
  const { localParticipant } = useLocalParticipant();
  const isSelf = participant.identity === localParticipant.identity;
  const [open, setOpen] = useState(false);
  const gender = genderFromMetadata(participant.metadata);

  return (
    <li className="relative">
      <button
        type="button"
        onClick={() => {
          if (!isSelf) {
            setOpen((value) => !value);
          }
        }}
        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-stone-900"
      >
        <span>
          <span className={speaking ? "text-amber-400" : ""}>
            {participant.name || "Guest"}
          </span>
          {isSelf ? <span className="ml-2 text-xs text-stone-500">you</span> : null}
          {isHost ? <span className="ml-2 text-xs text-amber-500">host</span> : null}
          {locallyMuted ? <span className="ml-2 text-xs text-stone-500">muted for you</span> : null}
        </span>
        {gender ? <span className="text-xs text-stone-500">{gender}</span> : null}
      </button>
      {open ? (
        <ParticipantMenu
          name={participant.name || "Guest"}
          locallyMuted={locallyMuted}
          isHost={localIsHost}
          onMessage={() => {
            onSelect("message");
            setOpen(false);
          }}
          onLocalMute={() => {
            onSelect("local-mute");
            setOpen(false);
          }}
          onReport={() => {
            onSelect("report");
            setOpen(false);
          }}
          onHostMute={() => {
            onSelect("host-mute");
            setOpen(false);
          }}
          onRemove={() => {
            onSelect("remove");
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </li>
  );
}

export function ParticipantList({
  participants,
  hostIdentity,
  mutedIdentities,
  onAction,
}: {
  participants: Participant[];
  hostIdentity: string | null;
  mutedIdentities: Set<string>;
  onAction: (
    participant: Participant,
    action: "message" | "local-mute" | "report" | "host-mute" | "remove",
  ) => void;
}) {
  const { localParticipant } = useLocalParticipant();
  const localIsHost = localParticipant.identity === hostIdentity;

  return (
    <ul className="divide-y divide-stone-900 rounded-2xl border border-stone-800">
      {participants.map((participant) => (
        <ParticipantRow
          key={participant.identity}
          participant={participant}
          isHost={participant.identity === hostIdentity}
          localIsHost={localIsHost}
          locallyMuted={mutedIdentities.has(participant.identity)}
          onSelect={(action) => onAction(participant, action)}
        />
      ))}
    </ul>
  );
}
