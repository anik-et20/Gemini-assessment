const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export type Turn = {
  student: string; margaret: string; tone: string;
  behaviours: string[]; trust: number; agitation: number;
};
export type Session = {
  state?: { trust: number; agitation: number; [key: string]: unknown };
  history: Turn[];
};
export type TurnResult = {
  exited: boolean; exit_message: string | null; session: Session;
  student_text: string; reply_text: string; audio_base64: string | null;
};
export type Point = {
  rating: "strong" | "developing" | "needs work";
  went_well: string; to_improve: string; quote: string; try_instead: string;
};
export type Feedback = { summary: string; communication: Point; consent: Point; dignity: Point };

async function request<T>(path: string, init: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(BASE + path, { ...init, signal: AbortSignal.timeout(90_000) });
  } catch {
    throw new Error("Can't reach the server. Check the backend is running, then try again.");
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(typeof body?.detail === "string" ? body.detail : "Something went wrong. Please try again.");
  }
  return response.json();
}

export function sendTurn(session: Session, input: { audio?: Blob; text?: string }) {
  const form = new FormData();
  form.append("session", JSON.stringify(session));
  if (input.audio) form.append("audio", input.audio, "turn.wav");
  if (input.text) form.append("text", input.text);
  return request<TurnResult>("/api/turn", { method: "POST", body: form });
}

export function getFeedback(session: Session) {
  return request<Feedback>("/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(session),
  });
}
