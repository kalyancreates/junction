export function RoomCard({
  id,
  name,
  description,
  occupancy,
  capacity,
  joining,
  onJoin,
}: {
  id: string;
  name: string;
  description: string;
  occupancy: number;
  capacity: number;
  joining: boolean;
  onJoin: (roomId: string) => void;
}) {
  const full = occupancy >= capacity;
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-stone-800 bg-stone-900 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">{name}</h2>
          <p className="text-sm text-stone-400">{description}</p>
        </div>
        <p className="text-sm text-stone-300">
          {occupancy}/{capacity}
        </p>
      </div>
      <button
        type="button"
        disabled={full || joining}
        onClick={() => onJoin(id)}
        className="h-11 rounded-full bg-amber-500 font-medium text-stone-950 disabled:cursor-not-allowed disabled:bg-stone-700 disabled:text-stone-400"
      >
        {full ? "Full" : joining ? "Joining…" : "Join"}
      </button>
    </article>
  );
}
