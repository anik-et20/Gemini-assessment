"""Backup phrase check for real student distress. The model also flags it."""
import os
import re

# Deliberately narrow: in-character frustration must not end the session
PATTERNS = [
    r"\bi (want|need|have) to stop\b(?! (you|and))",
    r"\bcan we stop( now| this| the (exercise|role ?play))?\s*[.?!]*$",
    r"\bi can'?t do this( anymore| any more)?\s*[.!]*$",
    r"\bi('m| am) (panicking|not ok|not okay|really upset|going to cry)\b",
    r"\bthis is (too much|really upsetting) for me\b",
    r"\b(kill|hurt|harm) myself\b",
    r"\bi want to die\b",
    r"\bstop the (exercise|role ?play|simulation)\b",
]


def looks_distressed(text: str) -> bool:
    lowered = text.lower().replace("\u2019", "'").strip()
    return any(re.search(p, lowered) for p in PATTERNS)


def exit_message() -> str:
    trainer = os.getenv("TRAINER_CONTACT", "your course trainer")
    return (
        "I'm stepping out of the role-play now. I'm not Margaret; this is a practice tool. "
        "It's completely fine to stop, and this is not marked against you. "
        f"Please talk to {trainer}. "
        "If you feel unsafe or need urgent help, call 112, or Tele-MANAS on 14416 in India."
    )
