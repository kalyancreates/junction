"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RoomCard } from "@/components/RoomCard";
import { loadJoinState, saveRoomSession } from "@/lib/session";
import type { RoomDefinition } from "@/types";

type RoomOccupancy = RoomDefinition & { occupancy: number };

export function RoomList() {
  const router = useRouter();
  const [rooms, setRooms] = useState<RoomOccupancy[]>([]);
  const [error, setError] = useState("");
  const [joiningId, setJoiningId] = useState<string | null>(null);

  useEffect(() => {
    if (!loadJoinState()) {
      router.replace("/join");
      return;
    }
    let cancelled = false;
    async function load() {
      const response = await fetch("/api/rooms");
      if (cancelled) {
        return;
      }
      if (!response.ok) {
        setError("Could not load rooms.");
        return;
      }
      setRooms((await response.json()) as RoomOccupancy[]);
    }
    void load();
    const timer = window.setInterval(() => {
      void load();
    }, 15_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [router]);

  async function onJoin(roomId: string) {
    const join = loadJoinState();
    if (!join) {
      router.replace("/join");
      return;
    }
    setJoiningId(roomId);
    setError("");
    try {
      const response = await fetch("/api/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...join, roomId }),
      });
      const payload = (await response.json()) as {
        error?: string;
        token?: string;
        identity?: string;
        livekitUrl?: string;
        roomId?: string;
      };
      if (!response.ok || !payload.token || !payload.identity || !payload.livekitUrl || !payload.roomId) {
        setError(payload.error ?? "Could not join that room.");
        return;
      }
      saveRoomSession({
        token: payload.token,
        identity: payload.identity,
        livekitUrl: payload.livekitUrl,
        roomId: payload.roomId,
      });
      router.push(`/room/${payload.roomId}`);
    } finally {
      setJoiningId(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {error ? <p className="text-sm text-red-400">{error}</p> : null}
      {rooms.map((room) => (
        <RoomCard
          key={room.id}
          {...room}
          joining={joiningId === room.id}
          onJoin={onJoin}
        />
      ))}
    </div>
  );
}
