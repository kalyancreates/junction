"use client";

import { FormEvent, useState } from "react";

export function ReportDialog({
  targetName,
  onClose,
  onSubmit,
}: {
  targetName: string;
  onClose: () => void;
  onSubmit: (reason: string) => Promise<void>;
}) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!reason.trim()) {
      setError("Please describe what happened.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onSubmit(reason.trim());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send report.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-md rounded-2xl border border-stone-800 bg-stone-900 p-5"
      >
        <h2 className="text-lg font-semibold">Report {targetName}</h2>
        <textarea
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={500}
          className="mt-4 h-28 w-full rounded-xl border border-stone-800 bg-stone-950 p-3 outline-none focus:border-amber-500"
          placeholder="What happened?"
        />
        {error ? <p className="mt-2 text-sm text-red-400">{error}</p> : null}
        <div className="mt-4 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="text-sm text-stone-400">
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="h-10 rounded-full bg-amber-500 px-4 text-sm font-medium text-stone-950"
          >
            Submit
          </button>
        </div>
      </form>
    </div>
  );
}
