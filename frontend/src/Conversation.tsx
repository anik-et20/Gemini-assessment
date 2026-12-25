import { useEffect, useRef, useState } from "react";
import type { Session } from "./api";
import { Margaret, MicIcon, type Mood } from "./Art";

const CAPTION: Record<Mood, string> = {
  relaxed: "Margaret's shoulders drop and she looks at you.",
  wary: "Margaret folds her arms and watches you.",
  upset: "Margaret turns her head away and grips her cardigan.",
};

/** Body language only: no scores are shown during the role-play. */
function moodOf(session: Session): Mood {
  const state = session.state;
  if (!state) return "wary";
  if (state.agitation >= 60) return "upset";
  return state.trust >= 60 ? "relaxed" : "wary";
}

type Props = {
  session: Session; busy: boolean; speaking: boolean; recording: boolean; error: string;
  onMic: () => void; onText: (text: string) => Promise<boolean>; onFinish: () => void; onHelp: () => void;
};

export default function Conversation(props: Props) {
  const { session, busy, speaking, recording, error } = props;
  const [typed, setTyped] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const mood = moodOf(session);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [session, busy]);

  const status = recording ? "Listening to you" : busy ? "Margaret is thinking" : speaking ? "Margaret is speaking" : "Margaret is waiting";

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <header className="flex flex-wrap items-center justify-between gap-4 px-4 py-4 md:px-8">
        <div className="font-display text-[22px] font-bold">Talk with Margaret</div>
        <button className="min-h-11 rounded-full border-2 border-rose bg-white px-5 font-bold text-rose hover:bg-[#fcebef]" onClick={props.onHelp}>
          Pause and get help
        </button>
      </header>
      <main className="flex min-h-0 flex-1 flex-col gap-6 px-4 pb-5 md:px-8 md:pb-8 lg:flex-row">
        <section className="flex flex-col items-center justify-center gap-3 rounded-3xl bg-panel p-4 text-white md:p-8 lg:w-[45%] lg:gap-5">
          <Margaret mood={mood} className="max-h-44 w-full max-w-sm lg:max-h-[50vh]" />
          <p className="text-center text-lg leading-normal">{CAPTION[mood]}</p>
          <p className="flex items-center gap-3 text-mist" aria-live="polite">
            <svg width="72" height="28" viewBox="0 0 72 28" aria-hidden="true" stroke="#F6D58E" strokeWidth="5" strokeLinecap="round"
              className={speaking || recording ? "animate-pulse motion-reduce:animate-none" : "opacity-40"}>
              <path d="M4 11v6M16 5v18M28 9v10M40 2v24M52 7v14M64 12v4" />
            </svg>
            {status}
          </p>
        </section>
        <section className="flex min-h-0 flex-1 flex-col gap-4">
          <div ref={log} className="card flex max-h-[60vh] min-h-64 flex-1 flex-col overflow-y-auto p-5 text-lg leading-normal md:p-7 lg:max-h-none" aria-live="polite">
            <div className="mt-auto flex flex-col gap-4">
              {!session.history.length && <p className="text-muted">Margaret is sitting in her armchair by the window. Say hello.</p>}
              {session.history.map((turn, i) => (
                <div key={i} className="flex flex-col gap-4">
                  <div className="max-w-[85%] self-end rounded-[20px_20px_4px_20px] bg-teal px-4 py-3.5 text-white">
                    <div className="text-[13px] font-bold text-[#cfe3df]">You</div>{turn.student}
                  </div>
                  <div className="max-w-[85%] self-start rounded-[20px_20px_20px_4px] border border-line bg-paper px-4 py-3.5">
                    <div className="text-[13px] font-bold text-teal">Margaret</div>{turn.margaret}
                  </div>
                </div>
              ))}
              {busy && <p className="text-muted">One moment…</p>}
            </div>
          </div>
          {error && <p className="rounded-xl bg-amber-100 p-3 text-amber-950" role="alert">{error}</p>}
          <div className="card flex flex-col gap-3.5 p-4">
            <button disabled={busy} onClick={props.onMic}
              className={`inline-flex min-h-16 items-center gap-3 self-center rounded-full border-[6px] px-10 text-lg font-bold text-white ${recording ? "border-[#f3cdd6] bg-rose" : "border-[#cfe3df] bg-teal"}`}>
              <MicIcon />{recording ? "Stop and send" : "Tap to speak"}
            </button>
            <div className="flex flex-wrap gap-3">
              <form className="flex min-w-0 flex-[1_1_260px] gap-2" onSubmit={async (e) => {
                e.preventDefault();
                if (typed.trim() && !busy && !recording && (await props.onText(typed))) setTyped("");
              }}>
                <input value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={2000}
                  aria-label="Type what you would say" placeholder="Or type what you'd say"
                  className="min-h-12 min-w-0 flex-1 rounded-full border border-[#7f9794] px-5" />
                {typed.trim() && <button className="btn-outline" disabled={busy || recording}>Send</button>}
              </form>
              <button className="btn-outline" disabled={busy || !session.history.length} onClick={props.onFinish}>End and get feedback</button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
