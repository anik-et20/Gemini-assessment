import { useCallback, useEffect, useRef, useState } from "react";

const MAX_SECONDS = 30; // Sarvam limits each short recording
const RATE = 16000;

/** Browsers record webm or mp4; convert to 16 kHz mono WAV, which Sarvam accepts. */
async function toWav(blob: Blob): Promise<Blob> {
  const context = new AudioContext();
  const decoded = await context.decodeAudioData(await blob.arrayBuffer());
  await context.close();
  const offline = new OfflineAudioContext(1, Math.ceil(decoded.duration * RATE), RATE);
  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.connect(offline.destination);
  source.start();
  const samples = (await offline.startRendering()).getChannelData(0);

  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const write = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  write(0, "RIFF"); view.setUint32(4, 36 + samples.length * 2, true); write(8, "WAVEfmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true); view.setUint32(28, RATE * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  write(36, "data"); view.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 0x7fff, true));
  return new Blob([view], { type: "audio/wav" });
}

export function useRecorder(onAudio: (wav: Blob) => void, onError: (message: string) => void) {
  const [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<number>(undefined);
  const discard = useRef(false);
  const callbacks = useRef({ onAudio, onError });
  callbacks.current = { onAudio, onError };

  const stop = useCallback((throwAway = false) => {
    discard.current = throwAway;
    window.clearTimeout(timer.current);
    if (recorder.current?.state === "recording") recorder.current.stop();
    setRecording(false);
  }, []);

  const start = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const current = new MediaRecorder(stream);
      current.ondataavailable = (e) => chunks.push(e.data);
      current.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (discard.current) return;
        try {
          callbacks.current.onAudio(await toWav(new Blob(chunks, { type: current.mimeType })));
        } catch {
          callbacks.current.onError("That recording didn't work. Please try again.");
        }
      };
      discard.current = false;
      recorder.current = current;
      current.start();
      setRecording(true);
      timer.current = window.setTimeout(() => stop(), MAX_SECONDS * 1000);
    } catch {
      callbacks.current.onError("Microphone access is blocked. Allow it in your browser, or type instead.");
    }
  }, [stop]);

  useEffect(() => () => stop(true), [stop]);
  return { recording, start, stop };
}
