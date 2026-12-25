"""Shapes of the data passed between browser, server and model."""
from typing import Literal

from pydantic import BaseModel, Field

Tone = Literal["calm", "neutral", "rushed", "forceful"]

Behaviour = Literal[
    # respectful
    "introduced_self", "used_name", "asked_permission", "offered_choice",
    "explained", "acknowledged_feelings", "asked_why", "respected_refusal",
    "eased_cold", "eased_fall_fear", "eased_privacy",
    # harmful
    "rushed", "forced", "threatened", "dismissed", "talked_down",
    "ignored_refusal", "deceived",
]


class Analysis(BaseModel):
    transcript: str
    tone: Tone
    behaviours: list[Behaviour] = Field(default_factory=list)
    student_distressed: bool = False


class State(BaseModel):
    trust: int = Field(35, ge=0, le=100)
    agitation: int = Field(30, ge=0, le=100)
    revealed: list[str] = Field(default_factory=list)
    eased: list[str] = Field(default_factory=list)
    stance: Literal["refusing", "wavering", "agreeing"] = "refusing"


class Turn(BaseModel):
    student: str = Field(max_length=2000)
    margaret: str = Field(max_length=2000)
    tone: Tone
    voice_tone: Tone | None = None
    behaviours: list[Behaviour] = Field(default_factory=list)
    trust: int
    agitation: int


class Session(BaseModel):
    state: State = Field(default_factory=State)
    history: list[Turn] = Field(default_factory=list, max_length=40)


class TurnResult(BaseModel):
    exited: bool = False
    exit_message: str | None = None
    session: Session
    student_text: str = ""
    reply_text: str = ""
    audio_base64: str | None = None


class Point(BaseModel):
    rating: Literal["strong", "developing", "needs work"]
    went_well: str
    to_improve: str
    quote: str = Field(description="Exact words the student said, or empty")
    try_instead: str


class Feedback(BaseModel):
    summary: str
    communication: Point
    consent: Point
    dignity: Point