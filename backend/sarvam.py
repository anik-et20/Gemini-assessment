"""All calls to Sarvam live here, so the rest of the app can be tested without it."""
import base64
import io
import json
import logging
import os
import re
import wave

from sarvamai import SarvamAI
from sarvamai.core.api_error import ApiError

import margaret
from models import Analysis, Feedback, Session, State

log = logging.getLogger("margaret")
_client: SarvamAI | None = None


def client() -> SarvamAI:
    global _client
    if _client is None:
        _client = SarvamAI(api_subscription_key=os.environ["SARVAM_API_KEY"], timeout=30)
    return _client


# "care student" is often heard as initials, such as KAS or K.E.A.
MISHEARD_CARE = re.compile(r"\bk\.?\s?[ae]\.?(\s?[as]\b\.?)?(?=\s+(student|assistant|worker))", re.IGNORECASE)


def transcribe(audio: bytes) -> str:
    response = client().speech_to_text.transcribe(
        file=("turn.wav", audio, "audio/wav"),
        model=os.getenv("MODEL_STT", "saaras:v3"),
        mode="transcribe",
        language_code="en-IN",
    )
    return MISHEARD_CARE.sub("care", (response.transcript or "").strip())


def _chat(system: str, user: str, max_tokens: int, schema=None) -> str:
    request = dict(
        model=os.getenv("MODEL_TEXT", "sarvam-105b"),
        messages=[{"role": "system", "content": system}, {"role": "user", "content": user}],
        reasoning_effort=None,  # off: faster, and no tokens spent on hidden reasoning
        temperature=0.2 if schema else 0.7,
        max_tokens=max_tokens,
    )
    if schema:
        json_schema = schema.model_json_schema()
        request["messages"][0]["content"] += (
            "\n\nReply with one JSON object only, matching this schema:\n" + json.dumps(json_schema))
        request["response_format"] = {
            "type": "json_schema",
            "json_schema": {"name": schema.__name__, "schema": json_schema},
        }
    try:
        response = client().chat.completions(**request)
    except ApiError as error:
        # If the schema itself is rejected, the prompt above still asks for JSON
        if not schema or error.status_code not in (400, 422):
            raise
        log.warning("Schema rejected (%s), retrying without it", error.body)
        request.pop("response_format")
        response = client().chat.completions(**request)
    if response.usage:  # use these numbers for the cost-per-session figure
        log.info("usage input=%s output=%s", response.usage.prompt_tokens,
                 response.usage.completion_tokens)
    return (response.choices[0].message.content or "").strip()


def _parse(schema, text: str):
    """Models sometimes wrap JSON in ``` fences or add a sentence around it."""
    return schema.model_validate_json(text[text.find("{"): text.rfind("}") + 1])


def _speed(audio: bytes, words: str) -> str:
    """Sarvam returns text only, so speaking speed is the one clue we keep about delivery."""
    try:
        with wave.open(io.BytesIO(audio)) as recording:
            seconds = recording.getnframes() / recording.getframerate()
    except (wave.Error, EOFError):
        return ""
    if seconds < 1.5 or len(words.split()) < 5:
        return ""  # too short to judge
    return (f"\nSpeaking speed: {len(words.split()) / seconds:.1f} words per second, including "
            "pauses. Above 3.5 is fast. Speed alone does not make someone rushed.")


def analyse(session: Session, text: str | None, audio: bytes | None) -> Analysis:
    said = text or transcribe(audio)
    if not said:
        return Analysis(transcript="", tone="neutral")
    prompt = (f"Conversation so far:\n{margaret.transcript(session)}\n\n"
              f"The student's latest turn:\n{said}" + (_speed(audio, said) if audio else ""))
    result = _parse(Analysis, _chat(margaret.ANALYSE, prompt, 500, Analysis))
    result.transcript = said  # never let the model rewrite the student's words
    return result


def reply(session: Session, state: State, student_text: str, latest: str = "") -> str:
    prompt = (f"{margaret.transcript(session)}\nStudent: {student_text}\n\n"
              "Write only Margaret's next words.")
    raised = any(margaret.WASHING.search(said)
                 for said in [*(t.student for t in session.history), student_text])
    text = _chat(margaret.reply_instruction(state, raised, latest), prompt, 200)
    return text.removeprefix("Margaret:").strip().strip('"') or "Sorry, love, what was that?"


def speak(text: str, state: State) -> bytes:
    """Returns a WAV file of Margaret saying the text."""
    pace = 0.95 if state.agitation >= 65 else 0.82
    response = client().text_to_speech.convert(
        text=text[:2000],
        language_code="en-IN",
        model=os.getenv("MODEL_TTS", "bulbul:v3"),
        speaker=os.getenv("TTS_VOICE", "roopa"),
        pace=pace,
        output_audio_codec="wav",
    )
    return base64.b64decode(response.audios[0])


def feedback(session: Session) -> Feedback:
    lines, trust = [], State().trust
    for turn in session.history:
        mark = "[KEY MISTAKE: her trust fell here] " if turn.trust < trust else ""
        trust = turn.trust
        heard = f"; voice sounded {turn.voice_tone}" if turn.voice_tone else ""
        lines.append(f"{mark}Student (tone: {turn.tone}{heard}; noted: {', '.join(turn.behaviours) or 'nothing'}): "
                     f"{turn.student}\nMargaret: {turn.margaret}")
    return _parse(Feedback, _chat(margaret.FEEDBACK, "\n".join(lines), 2000, Feedback))