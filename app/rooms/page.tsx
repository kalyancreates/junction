import { RoomList } from "@/components/RoomList";

export default function RoomsPage() {
  return (
    <main className="mx-auto flex min-h-full max-w-xl flex-col gap-8 px-6 py-16">
      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-amber-500">Junction</p>
        <h1 className="mt-3 text-3xl font-semibold">Choose a room</h1>
        <p className="mt-2 text-stone-400">No matchmaking. Join the conversation you want.</p>
      </div>
      <RoomList />
    </main>
  );
}
