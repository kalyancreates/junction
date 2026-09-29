import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-full max-w-xl flex-col justify-center gap-8 px-6 py-16">
      <p className="text-sm uppercase tracking-[0.2em] text-amber-500">Junction</p>
      <h1 className="text-4xl font-semibold tracking-tight">Pick a room. Join. Talk. Leave.</h1>
      <p className="text-lg leading-8 text-stone-400">
        Anonymous audio rooms. No accounts, no profiles, no recordings, no public chat.
      </p>
      <Link
        href="/join"
        className="inline-flex h-12 w-fit items-center rounded-full bg-amber-500 px-6 font-medium text-stone-950 hover:bg-amber-400"
      >
        Enter
      </Link>
    </main>
  );
}
