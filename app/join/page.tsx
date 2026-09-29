import { JoinForm } from "@/components/JoinForm";

export default function JoinPage() {
  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-8 px-6 py-16">
      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-amber-500">Junction</p>
        <h1 className="mt-3 text-3xl font-semibold">Who&apos;s joining?</h1>
        <p className="mt-2 text-stone-400">This stays in this browser tab. No account is created.</p>
      </div>
      <JoinForm />
    </main>
  );
}
