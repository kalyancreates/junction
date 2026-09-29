"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RoomView } from "@/components/RoomView";
import { tokenExpiresAt } from "@/lib/jwt";
import { clearRoomSession, loadRoomSession } from "@/lib/session";

export default function RoomPage({ params }: { params: Promise<{ roomId: string }> }) {
  const router = useRouter();
  const [roomId, setRoomId] = useState<string | null>(null);
  const [session, setSession] = useState<ReturnType<typeof loadRoomSession>>(null);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    void params.then((value) => {
      setRoomId(value.roomId);
      const loaded = loadRoomSession();
      if (!loaded || loaded.roomId !== value.roomId) {
        router.replace("/rooms");
        return;
      }
      const expiresAt = tokenExpiresAt(loaded.token);
      if (expiresAt !== null && expiresAt <= Date.now()) {
        setExpired(true);
        return;
      }
      setSession(loaded);
    });
  }, [params, router]);

  if (expired) {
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

  if (!roomId || !session) {
    return <p className="p-8 text-stone-400">Connecting…</p>;
  }

  return (
    <RoomView
      token={session.token}
      serverUrl={session.livekitUrl}
      roomId={session.roomId}
      identity={session.identity}
    />
  );
}
