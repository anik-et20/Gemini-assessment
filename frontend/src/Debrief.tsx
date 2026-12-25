import type { Feedback, Point, Session } from "./api";

const START_TRUST = 35; // matches backend State.trust
const BADGE = {
  strong: { label: "● Strong", style: "border-[#7cbf9c] bg-[#d8f1e4] text-[#0b5136]" },
  developing: { label: "◐ Developing", style: "border-[#d9b65c] bg-[#fdf0cc] text-[#6b4300]" },
  "needs work": { label: "○ Needs work", style: "border-[#efc3cd] bg-[#fcebef] text-rose" },
};

/** The turn where trust fell furthest, or -1 if it never fell. */
function keyMoment(trust: number[]) {
  let worst = -1, drop = 0;
  trust.forEach((value, i) => {
    const fall = (i ? trust[i - 1] : START_TRUST) - value;
    if (fall > drop) { drop = fall; worst = i; }
  });
  return worst;
}

function Chart({ trust, key_ }: { trust: number[]; key_: number }) {
  const x = (i: number) => (trust.length === 1 ? 500 : 40 + (i * 920) / (trust.length - 1));
  const y = (value: number) => 185 - value * 1.55;
  const step = Math.ceil(trust.length / 12);
  return (
    <div className="overflow-x-auto">
      <svg viewBox="0 0 1000 230" className="w-full min-w-[640px]" role="img" aria-label={`Trust out of 100 at each turn: ${trust.join(", ")}`}>
        <path d="M20 30H980M20 107H980M20 185H980" stroke="#D9E4E2" />
        <polyline points={trust.map((v, i) => `${x(i)},${y(v)}`).join(" ")} fill="none" stroke="#11423F" strokeWidth="4" strokeLinejoin="round" />
        {trust.map((v, i) => (
          <g key={i} textAnchor="middle" fontSize="15">
            <circle cx={x(i)} cy={y(v)} r={i === key_ ? 11 : 6} fill={i === key_ ? "#9F1239" : "#11423F"} />
            {(i % step === 0 || i === key_) && (
              <>
                <text x={x(i)} y={y(v) - 16} fill={i === key_ ? "#9F1239" : "#14201F"}>{v}</text>
                <text x={x(i)} y="218" fill="#46605D">{i + 1}</text>
              </>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

function Card({ title, point }: { title: string; point: Point }) {
  return (
    <section className="card flex flex-col items-start gap-3.5 p-6">
      <h2 className="font-display text-[22px] font-bold">{title}</h2>
      <span className={`rounded-full border px-3.5 py-1 font-bold ${BADGE[point.rating].style}`}>{BADGE[point.rating].label}</span>
      <p><strong>Went well:</strong> {point.went_well}</p>
      {point.quote && <p className="text-muted">You said: “{point.quote}”</p>}
      <div className="mt-auto self-stretch border-t border-line pt-3.5">
        <p><strong>Next time:</strong> {point.to_improve}</p>
        <p className="mt-2"><strong>Try:</strong> {point.try_instead}</p>
      </div>
    </section>
  );
}

type Props = { feedback: Feedback; session: Session; onRestart: () => void };

export default function Debrief({ feedback, session, onRestart }: Props) {
  const trust = session.history.map((t) => t.trust);
  const moment = keyMoment(trust);
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:px-12">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold text-balance md:text-4xl">
          {moment >= 0 ? "There's one moment to look at again." : "Here's how it went."}
        </h1>
        <button className="btn-primary" onClick={onRestart}>Practise again</button>
      </header>
      <p className="text-lg leading-relaxed">{feedback.summary}</p>
      <section className="card p-5 md:p-7">
        <h2 className="mb-3 font-display text-[22px] font-bold">How Margaret's trust changed</h2>
        <Chart trust={trust} key_={moment} />
        <p className="text-sm text-muted">Trust out of 100, turn by turn</p>
        {moment >= 0 && (
          <div className="mt-4 flex flex-col gap-3.5 rounded-2xl border border-[#efc3cd] bg-[#fcebef] p-6 text-[17px] leading-relaxed">
            <strong className="text-lg text-rose">Key moment · Turn {moment + 1}</strong>
            <p><strong>You said:</strong> “{session.history[moment].student}”</p>
            <p>{feedback.consent.to_improve}</p>
            <p className="rounded-xl bg-white px-4 py-3.5"><strong>Try:</strong> {feedback.consent.try_instead}</p>
          </div>
        )}
      </section>
      <div className="grid gap-6 md:grid-cols-3">
        <Card title="Communication" point={feedback.communication} />
        <Card title="Consent" point={feedback.consent} />
        <Card title="Dignity" point={feedback.dignity} />
      </div>
      <p className="text-muted">Practice feedback from an AI. It is not a formal assessment and can be wrong.</p>
    </main>
  );
}
