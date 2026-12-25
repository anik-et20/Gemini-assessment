import { useRef, useState } from "react";
import { getFeedback, sendTurn, type Feedback, type Session } from "./api";
import Briefing from "./Briefing";
import Conversation from "./Conversation";
import Debrief from "./Debrief";
import SafetyExit from "./SafetyExit";
import { useRecorder } from "./useRecorder";

type Screen = "briefing" | "talking" | "debrief" | "exited";

const HELP_MESSAGE =
  "We've stopped the role-play. It's completely fine to stop, and it is not marked against you. " +
  "Please talk to your practice trainer.";

export default function App() {
  const [screen, setScreen] = useState<Screen>("briefing");
  const [session, setSession] = useState<Session>({ history: [] });
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [speaking, setSpeaking] = useState(false);

  // Replies that arrive after the student has left are ignored
  const run = useRef(0);
  const audio = useRef<HTMLAudioElement | null>(null);

  function silence() {
    audio.current?.pause();
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }

  function say(text: string, wav: string | null) {
    silence();
    const fallback = () => {
      const speech = new SpeechSynthesisUtterance(text);
      speech.lang = "en-GB";
      speech.rate = 0.85;
      speech.onend = () => setSpeaking(false);
      window.speechSynthesis.speak(speech);
    };
    setSpeaking(true);
    if (!wav) return fallback();
    audio.current = new Audio(`data:audio/wav;base64,${wav}`);
    audio.current.onended = () => setSpeaking(false);
    audio.current.play().catch(fallback);
  }

  /** Resolves true when the turn was accepted, so typed text is only cleared then. */
  async function submit(input: { audio?: Blob; text?: string }): Promise<boolean> {
    const id = run.current;
    setBusy(true);
    setError("");
    try {
      const result = await sendTurn(session, input);
      if (id !== run.current) return false;
      if (result.exited) {
        leave();
        return true;
      }
      setSession(result.session);
      say(result.reply_text, result.audio_base64);
      return true;
    } catch (e) {
      if (id === run.current) setError((e as Error).message);
      return false;
    } finally {
      if (id === run.current) setBusy(false);
    }
  }

  const recorder = useRecorder((wav) => submit({ audio: wav }), setError);

  function leave() {
    run.current++;
    recorder.stop(true);
    silence();
    setBusy(false);
    setError("");
    setScreen("exited");
    say(HELP_MESSAGE, null);
  }

  async function finish() {
    const id = ++run.current;
    recorder.stop(true);
    silence();
    setBusy(true);
    setError("");
    try {
      const result = await getFeedback(session);
      if (id !== run.current) return;
      setFeedback(result);
      setScreen("debrief");
    } catch (e) {
      if (id === run.current) setError((e as Error).message);
    } finally {
      if (id === run.current) setBusy(false);
    }
  }

  function restart() {
    run.current++;
    silence();
    setSession({ history: [] });
    setFeedback(null);
    setError("");
    setBusy(false);
    setScreen("briefing");
  }

  if (screen === "briefing") return <Briefing onStart={() => setScreen("talking")} />;
  if (screen === "exited") return <SafetyExit onReturn={restart} />;
  if (screen === "debrief" && feedback) {
    return <Debrief feedback={feedback} session={session} onRestart={restart} />;
  }
  return (
    <Conversation
      session={session} busy={busy} speaking={speaking} recording={recorder.recording} error={error}
      onMic={() => { if (recorder.recording) recorder.stop(); else { silence(); recorder.start(); } }}
      onText={(text) => submit({ text })} onFinish={finish} onHelp={leave}
    />
  );
}
