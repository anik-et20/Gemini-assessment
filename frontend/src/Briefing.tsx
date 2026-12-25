import { useRef } from "react";
import { MicIcon, MorningScene } from "./Art";

const GOALS = [
  { title: "Communication", text: "Listen, and go at her pace.", icon: "M4 5h16v11H9l-5 4z" },
  { title: "Consent", text: "Ask, offer choices, accept no.", icon: "M4 12l5 5L20 6" },
  { title: "Dignity", text: "Protect her privacy and pride.", icon: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z" },
];

export default function Briefing({ onStart }: { onStart: () => void }) {
  const privacy = useRef<HTMLDialogElement>(null);
  return (
    <main className="flex min-h-dvh flex-col md:flex-row">
      <div className="flex flex-col justify-between gap-2 bg-panel px-5 py-4 text-white md:w-[42%] md:gap-8 md:p-12">
        <div className="font-display text-[22px] font-bold">Talk with Margaret</div>
        <MorningScene className="mx-auto max-h-36 w-full max-w-md md:max-h-[60vh]" />
        <p className="hidden text-lg leading-normal text-mist md:block">
          Margaret, 82. Retired teacher. Likes tea with one sugar, her garden, and the radio.
        </p>
      </div>
      <div className="flex flex-1 flex-col justify-center gap-4 px-5 py-6 md:gap-7 md:px-[5vw] md:py-12">
        <h1 className="max-w-[14em] font-display text-[32px] leading-tight font-bold text-balance md:text-5xl">
          It's morning. Margaret doesn't want a shower.
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed md:text-xl">
          She has mild memory loss. Talk with her as you would with a real resident. A shower is not the only good outcome.
        </p>
        <ul className="order-2 grid gap-5 sm:grid-cols-3 md:order-none">
          {GOALS.map((goal) => (
            <li key={goal.title} className="border-t border-[#b9c7c4] pt-3.5">
              <div className="flex items-center gap-2 font-bold">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#11423F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
                  <path d={goal.icon} />
                </svg>
                {goal.title}
              </div>
              <p className="mt-1.5 text-muted">{goal.text}</p>
            </li>
          ))}
        </ul>
        <div className="order-1 flex flex-col items-start gap-3 md:order-none">
          <button className="btn-primary text-xl" onClick={onStart}><MicIcon />Start the conversation</button>
          <span className="text-muted">Microphone required · You can stop at any time.</span>
        </div>
        <p className="order-3 text-[15px] text-muted md:order-none">
          Margaret is fictional. Don't use real names or details about real people. Your voice is sent to{" "}
          <button className="text-teal underline underline-offset-4" onClick={() => privacy.current?.showModal()}>Sarvam AI</button>{" "}
          to be processed, and to Google Gemini to judge your tone of voice.
        </p>
      </div>
      <dialog ref={privacy} aria-label="How your audio is handled" className="m-auto max-w-md rounded-2xl p-7 leading-relaxed text-ink backdrop:bg-teal/60">
        <h2 className="mb-3 font-display text-xl font-bold">How your audio is handled</h2>
        <p className="mb-2.5">The app records only between the two taps of the mic button.</p>
        <p className="mb-2.5">The recording goes to this app's server, then to Sarvam AI to be turned into text. The text of the conversation is also sent to Sarvam AI for Margaret's replies, her voice and your feedback.</p>
        <p className="mb-2.5">If tone checking is switched on, the recording also goes to Google Gemini, which judges how your voice sounds. On Google's free tier it may be used to improve Google's products, so use practice speech only.</p>
        <p className="mb-5">This app does not save your recordings. The privacy terms of Sarvam AI and Google apply to what they receive.</p>
        <button className="btn-primary" onClick={() => privacy.current?.close()}>Close</button>
      </dialog>
    </main>
  );
}