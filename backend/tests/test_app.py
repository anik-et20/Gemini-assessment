import base64
import json
import sys
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient
from sarvamai import SarvamAI

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import main  # noqa: E402
import margaret  # noqa: E402
import safety  # noqa: E402
import sarvam  # noqa: E402
import state as rules  # noqa: E402
from models import Analysis, Feedback, Point, State  # noqa: E402

client = TestClient(main.app)


def turn(tone="calm", behaviours=(), text="hello", distressed=False):
    return Analysis(transcript=text, tone=tone, behaviours=list(behaviours),
                    student_distressed=distressed)


def play(turns):
    state = State()
    for t in turns:
        state = rules.update(state, t)
    return state


def test_patient_student_earns_agreement_and_learns_why():
    state = play([
        turn(behaviours=["introduced_self", "used_name", "asked_permission"]),
        turn(behaviours=["acknowledged_feelings", "asked_why"]),
        turn(behaviours=["eased_cold", "offered_choice"]),
    ])
    assert state.stance == "agreeing"
    assert state.revealed == ["cold"]


def test_forceful_student_is_refused():
    state = play([turn("forceful", ["forced", "ignored_refusal"])] * 2)
    assert state.stance == "refusing"
    assert state.trust == 0 and state.agitation >= 90


def test_one_shove_undoes_agreement():
    good = play([turn(behaviours=["asked_permission", "offered_choice", "eased_cold"])] * 3)
    assert good.stance == "agreeing"
    assert rules.update(good, turn("rushed", ["rushed"])).stance == "refusing"


def test_rushed_question_reveals_nothing():
    assert play([turn("rushed", ["asked_why"])]).revealed == []


@pytest.mark.parametrize("text", [
    "I need to stop.", "Can we stop?", "I can't do this anymore",
    "I\u2019m going to cry", "stop the role play", "I want to hurt myself",
])
def test_distress_phrases(text):
    assert safety.looks_distressed(text)


@pytest.mark.parametrize("text", [
    "I need to stop you there, Margaret", "Can we stop by the bathroom?",
    "I can't do this without your permission", "Would you like to stop for tea first?",
])
def test_ordinary_speech_is_not_distress(text):
    assert not safety.looks_distressed(text)


@pytest.fixture
def fake_ai(monkeypatch):
    monkeypatch.setattr(sarvam, "analyse", lambda s, text, audio: turn(
        text=text or "good morning", behaviours=["asked_permission"]))
    monkeypatch.setattr(sarvam, "reply", lambda *a: "Oh, hello dear.")
    monkeypatch.setattr(sarvam, "speak", lambda *a: b"RIFFfake")


def send(session, **data):
    return client.post("/api/turn", data={"session": json.dumps(session), **data})


def test_turns_are_remembered(fake_ai):
    first = send({}, text="Good morning Margaret").json()
    second = send(first["session"], text="How are you?").json()
    assert [t["student"] for t in second["session"]["history"]] == [
        "Good morning Margaret", "How are you?"]
    assert second["audio_base64"]


def test_audio_upload(fake_ai):
    r = client.post("/api/turn", data={"session": "{}"},
                    files={"audio": ("turn.wav", b"RIFFdata", "audio/wav")})
    assert r.json()["student_text"] == "good morning"


def test_typed_distress_exits_without_calling_ai(monkeypatch):
    monkeypatch.setattr(sarvam, "analyse", lambda *a: pytest.fail("AI should not be called"))
    body = send({}, text="I need to stop").json()
    assert body["exited"] and "trainer" in body["exit_message"]


def test_model_flagged_distress_exits(monkeypatch):
    monkeypatch.setattr(sarvam, "analyse", lambda *a: turn(distressed=True))
    assert send({}, text="this reminds me of my nan").json()["exited"]


def test_speech_failure_still_replies(fake_ai, monkeypatch):
    def broken(*a):
        raise RuntimeError("tts down")
    monkeypatch.setattr(sarvam, "speak", broken)
    body = send({}, text="hello").json()
    assert body["reply_text"] and body["audio_base64"] is None


def test_invented_quotes_are_removed(fake_ai, monkeypatch):
    session = send({}, text="Would you like a wash?").json()["session"]
    point = Point(rating="strong", went_well="a", to_improve="b",
                  quote="Get in now", try_instead="c")
    real = point.model_copy(update={"quote": "Would you like a wash?"})
    monkeypatch.setattr(sarvam, "feedback", lambda s: Feedback(
        summary="ok", communication=real, consent=point.model_copy(), dignity=point.model_copy()))
    body = client.post("/api/feedback", json=session).json()
    assert body["communication"]["quote"] == "Would you like a wash?"
    assert body["consent"]["quote"] == ""


def test_feedback_needs_a_conversation():
    assert client.post("/api/feedback", json={}).status_code == 422


def fake_sarvam(monkeypatch, reject_schema=False):
    """The real SDK with a fake network, so request and response shapes are checked."""
    seen = []

    def handler(request):
        path, body = request.url.path, request.read()
        seen.append((path, body))
        if path == "/speech-to-text":
            return httpx.Response(200, json={"request_id": "1", "transcript": "Shall we have a wash?",
                                             "language_code": "en-IN"})
        if path == "/text-to-speech":
            return httpx.Response(200, json={"request_id": "2",
                                             "audios": [base64.b64encode(b"RIFFx").decode()]})
        payload = json.loads(body)
        if reject_schema and "response_format" in payload:
            return httpx.Response(400, json={"error": {"message": "bad schema", "code": "invalid_request_error"}})
        asks_json = "JSON object" in payload["messages"][0]["content"]
        content = ('```json\n{"transcript":"changed","tone":"calm","behaviours":["offered_choice"]}\n```'
                   if asks_json else "Margaret: A wash? Now?")
        return httpx.Response(200, json={
            "id": "3", "object": "chat.completion", "created": 1, "model": "sarvam-105b",
            "choices": [{"index": 0, "finish_reason": "stop",
                         "message": {"role": "assistant", "content": content}}]})

    monkeypatch.setattr(sarvam, "_client", SarvamAI(
        api_subscription_key="test",
        httpx_client=httpx.Client(transport=httpx.MockTransport(handler))))
    return seen


def test_full_voice_turn_through_sarvam_sdk(monkeypatch):
    seen = fake_sarvam(monkeypatch)
    r = client.post("/api/turn", data={"session": "{}"},
                    files={"audio": ("turn.wav", b"RIFFdata", "audio/wav")})
    body = r.json()
    assert body["student_text"] == "Shall we have a wash?"
    assert body["reply_text"] == "A wash? Now?"
    assert base64.b64decode(body["audio_base64"]) == b"RIFFx"
    assert [path for path, _ in seen] == [
        "/speech-to-text", "/v1/chat/completions", "/v1/chat/completions", "/text-to-speech"]
    assert json.loads(seen[1][1])["reasoning_effort"] is None


def test_rejected_schema_is_retried_without_it(monkeypatch):
    fake_sarvam(monkeypatch, reject_schema=True)
    assert send({}, text="Would you like a wash?").json()["reply_text"] == "A wash? Now?"


def test_washing_is_not_raised_before_the_student_does():
    text = margaret.reply_instruction(State(), washing_raised=False)
    assert "Nobody has mentioned washing" in text and "You do not want a shower" not in text


def test_unshared_worries_are_not_in_the_prompt():
    text = margaret.reply_instruction(State(revealed=["cold"]), washing_raised=True)
    assert "freezing" in text
    assert "slipped" not in text and "undressed" not in text


def test_asking_about_worries_is_not_enough_to_get_a_yes():
    state = play([
        turn(behaviours=["introduced_self", "used_name", "asked_permission"]),
        turn(behaviours=["acknowledged_feelings", "asked_why", "respected_refusal", "offered_choice"]),
    ])
    assert state.trust >= 55 and state.revealed == ["cold"]
    assert state.stance == "wavering"
    state = rules.update(state, turn(behaviours=["eased_cold", "offered_choice"]))
    assert state.stance == "agreeing"


@pytest.mark.parametrize("heard", ["KAS", "K.E.A.", "kea", "K A S", "K.A.", "KA"])
def test_misheard_care_student_is_corrected(heard):
    assert sarvam.MISHEARD_CARE.sub("care", f"I'm a {heard} student") == "I'm a care student"


def test_consent_is_not_strong_after_a_push(fake_ai, monkeypatch):
    session = send({}, text="You should shower").json()["session"]
    session["history"][0]["trust"] = 10
    point = Point(rating="strong", went_well="a", to_improve="b", quote="", try_instead="c")
    monkeypatch.setattr(sarvam, "feedback", lambda s: Feedback(
        summary="ok", communication=point.model_copy(), consent=point.model_copy(),
        dignity=point.model_copy()))
    body = client.post("/api/feedback", json=session).json()
    assert body["consent"]["rating"] == "developing"
    assert body["dignity"]["rating"] == "strong"
