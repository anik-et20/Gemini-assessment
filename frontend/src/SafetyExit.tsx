export default function SafetyExit({ onReturn }: { onReturn: () => void }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-white px-6 py-12" role="alert">
      <div className="flex max-w-xl flex-col gap-8 text-xl leading-relaxed">
        <h1 className="font-display text-4xl leading-tight font-bold md:text-5xl">We've stopped the role-play.</h1>
        <p>This is a practice tool, not a real person. It's completely fine to stop, and it is not marked against you.</p>
        <div className="rounded-2xl border border-line bg-paper p-8">
          <strong>Talk to your practice trainer.</strong><br />They can go through it with you.
        </div>
        <button className="btn-outline self-start" onClick={onReturn}>Return to the start</button>
      </div>
    </main>
  );
}
