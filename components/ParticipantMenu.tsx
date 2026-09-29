"use client";

const itemClass =
  "block w-full rounded-lg px-2 py-2 text-left text-sm hover:bg-stone-800";

export function ParticipantMenu({
  name,
  locallyMuted,
  isHost,
  onMessage,
  onLocalMute,
  onReport,
  onHostMute,
  onRemove,
  onClose,
}: {
  name: string;
  locallyMuted: boolean;
  isHost: boolean;
  onMessage: () => void;
  onLocalMute: () => void;
  onReport: () => void;
  onHostMute: () => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  return (
    <div className="absolute right-0 top-10 z-10 w-52 rounded-xl border border-stone-800 bg-stone-900 p-2 shadow-xl">
      <p className="px-2 pb-2 text-sm text-stone-400">{name}</p>
      <button type="button" className={itemClass} onClick={onMessage}>
        Message
      </button>
      <button type="button" className={itemClass} onClick={onLocalMute}>
        {locallyMuted ? "Unmute for me" : "Mute for me"}
      </button>
      <button type="button" className={itemClass} onClick={onReport}>
        Report
      </button>
      {isHost ? (
        <>
          <button type="button" className={itemClass} onClick={onHostMute}>
            Mute for room
          </button>
          <button type="button" className={`${itemClass} text-red-300`} onClick={onRemove}>
            Remove
          </button>
        </>
      ) : null}
      <button type="button" className={`${itemClass} text-stone-500`} onClick={onClose}>
        Close
      </button>
    </div>
  );
}
