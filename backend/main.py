import base64
import logging
import os

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import ValidationError

import margaret
import safety
import sarvam
import state as rules
import tone
from models import Feedback, Session, Turn, TurnResult

load_dotenv()
logging.basicConfig(level=logging.INFO)
log = logging.getLogger("margaret")

MAX_AUDIO_BYTES = 3_000_000  # about 90 seconds of 16 kHz mono WAV
MAX_TURNS = 30

app = FastAPI(title="Margaret")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("ALLOWED_ORIGIN", "http://localhost:5173")],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


def ai_error(error: Exception) -> HTTPException:
    log.exception("AI call failed")
    status = getattr(error, "status_code", None)
    if status == 429:
        return HTTPException(429, "Sarvam's rate or credit limit was reached. Check your credits, or wait a minute.")
    if status in (401, 403):
        return HTTPException(502, "Sarvam rejected the request. Check SARVAM_API_KEY in backend/.env.")
    return HTTPException(502, "Margaret couldn't respond just now. Please try that again.")


def exited(session: Session, student_text: str) -> TurnResult:
    return TurnResult(exited=True, exit_message=safety.exit_message(),
                      session=session, student_text=student_text)


@app.get("/api/health")
def health():
    return {"ok": True}


# Plain "def" so FastAPI runs the blocking AI calls in a thread pool
@app.post("/api/turn", response_model=TurnResult)
def turn(session: str = Form(...), text: str | None = Form(None),
         audio: UploadFile | None = File(None)):
    try:
        current = Session.model_validate_json(session)
    except ValidationError:
        raise HTTPException(422, "The session data is invalid. Please start again.")
    if len(current.history) >= MAX_TURNS:
        raise HTTPException(409, "This session is full. End it to see your feedback.")

    data = audio.file.read(MAX_AUDIO_BYTES + 1) if audio else None
    text = (text or "").strip()[:2000]
    if data and len(data) > MAX_AUDIO_BYTES:
        raise HTTPException(413, "That recording is too long. Try a shorter one.")
    if not data and not text:
        raise HTTPException(422, "Say or type something first.")

    # Typed distress is caught even if the AI service is down
    if text and safety.looks_distressed(text):
        return exited(current, text)

    listening = tone.start(data)  # runs alongside the other calls
    try:
        analysis = sarvam.analyse(current, text, data)
    except Exception as error:
        raise ai_error(error)

    said = (text or analysis.transcript).strip()[:2000]
    if analysis.student_distressed or safety.looks_distressed(said):
        return exited(current, said)
    if not said:
        raise HTTPException(422, "I didn't catch any words. Please try again.")

    voice = tone.result(listening)
    if data:
        rate = tone.speaking_rate(data, said)
        log.info("tone: words=%s voice=%s speed=%s", analysis.tone, voice or "not checked",
                 f"{rate:.1f} words/sec" if rate else "too short to judge")
        # Speed is measured, so it counts whatever the AI thought it heard
        if tone.is_fast(rate) and voice != "forceful":
            voice = "rushed"
    analysis.tone = tone.combine(analysis.tone, voice)

    new_state = rules.update(current.state, analysis)
    try:
        latest = margaret.manner(analysis.tone, analysis.behaviours)
        reply_text = sarvam.reply(current, new_state, said, latest)[:2000]
    except Exception as error:
        raise ai_error(error)

    try:
        audio_b64 = base64.b64encode(sarvam.speak(reply_text, new_state)).decode()
    except Exception:
        log.exception("Speech failed; the browser voice will be used")
        audio_b64 = None

    current.history.append(Turn(
        student=said, margaret=reply_text, tone=analysis.tone, voice_tone=voice,
        behaviours=analysis.behaviours, trust=new_state.trust, agitation=new_state.agitation))
    current.state = new_state
    return TurnResult(session=current, student_text=said, reply_text=reply_text,
                      audio_base64=audio_b64)


@app.post("/api/feedback", response_model=Feedback)
def give_feedback(session: Session):
    if not session.history:
        raise HTTPException(422, "Talk to Margaret before asking for feedback.")
    try:
        result = sarvam.feedback(session)
    except Exception as error:
        raise ai_error(error)

    # A push that cost trust can be repaired, but consent was not "strong" throughout
    trust, fell = Session().state.trust, False
    for t in session.history:
        fell, trust = fell or t.trust < trust, t.trust
    if fell and result.consent.rating == "strong":
        result.consent.rating = "developing"

    # Never show the student a quote they did not say
    said = " | ".join(t.student for t in session.history).lower()
    for point in (result.communication, result.consent, result.dignity):
        if point.quote.strip().strip('"').lower() not in said:
            point.quote = ""
    return result