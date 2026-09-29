"use client";

import { FormEvent, useMemo, useRef, useState } from "react";
import type { PrivateMessage } from "@/types";
import { MAX_MESSAGE_LENGTH } from "@/types";

export function PrivateMessagePanel({
  targetName,
  localIdentity,
  messages,
  onSend,
  onClose,
}: {
  targetName: string;
  localIdentity: string;
  messages: PrivateMessage[];
  onSend: (text: string) => Promise<void> | void;
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const times = useRef<number[]>([]);

  const visible = useMemo(() => messages.slice(-50), [messages]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setError("Message is required.");
      return;
    }
    const now = Date.now();
    times.current = times.current.filter((time) => now - time < 10_000);
    if (times.current.length >= 10) {
      setError("Slow down. You can send 10 messages every 10 seconds.");
      return;
    }
    times.current.push(now);
    try {
      await onSend(trimmed);
      setText("");
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send.");
    }
  }

  return (
    <aside className="flex h-80 flex-col rounded-2xl border border-stone-800 bg-stone-900">
      <div className="flex items-center justify-between border-b border-stone-800 px-4 py-3">
        <h2 className="font-medium">{targetName}</h2>
        <button type="button" onClick={onClose} className="text-stone-400">
          Close
        </button>
      </div>
      <ol className="flex-1 space-y-2 overflow-y-auto px-4 py-3 text-sm">
        {visible.map((message) => (
          <li key={message.messageId}>
            <span className="text-stone-500">
              {message.senderId === localIdentity ? "You" : targetName}:{" "}
            </span>
            {message.text}
          </li>
        ))}
      </ol>
      <form onSubmit={submit} className="flex gap-2 border-t border-stone-800 p-3">
        <input
          value={text}
          maxLength={MAX_MESSAGE_LENGTH}
          onChange={(event) => setText(event.target.value)}
          placeholder={`Message ${targetName}...`}
          className="h-10 flex-1 rounded-xl border border-stone-800 bg-stone-950 px-3 outline-none focus:border-amber-500"
        />
        <button
          type="submit"
          className="h-10 rounded-full bg-amber-500 px-4 text-sm font-medium text-stone-950"
        >
          Send
        </button>
      </form>
      {error ? <p className="px-4 pb-3 text-sm text-red-400">{error}</p> : null}
    </aside>
  );
}
