"""Margaret's trust and agitation. Plain code, so it is predictable and testable."""
from models import Analysis, State

TONE_EFFECT = {  # (trust, agitation)
    "calm": (4, -6),
    "neutral": (0, 0),
    "rushed": (-8, 12),
    "forceful": (-14, 18),
}

BEHAVIOUR_EFFECT = {
    "introduced_self": (5, -3),
    "used_name": (3, -2),
    "asked_permission": (7, -5),
    "offered_choice": (8, -6),
    "explained": (4, -3),
    "acknowledged_feelings": (8, -8),
    "asked_why": (6, -3),
    "respected_refusal": (10, -10),
    "eased_cold": (8, -5),
    "eased_fall_fear": (8, -5),
    "eased_privacy": (8, -5),
    "rushed": (-6, 8),
    "forced": (-18, 22),
    "threatened": (-25, 28),
    "dismissed": (-12, 12),
    "talked_down": (-10, 10),
    "ignored_refusal": (-14, 16),
    "deceived": (-10, 6),
}

HARMFUL = {"rushed", "forced", "threatened", "dismissed", "talked_down",
           "ignored_refusal", "deceived"}

# Margaret's reasons, in the order she is willing to share them
CONCERNS = ["cold", "fall", "privacy"]


def clamp(value: int) -> int:
    return max(0, min(100, value))


def update(state: State, analysis: Analysis) -> State:
    trust_change, agitation_change = TONE_EFFECT[analysis.tone]
    behaviours = set(analysis.behaviours)
    # Polite words said in a harsh way earn no credit
    if analysis.tone in ("rushed", "forceful"):
        behaviours &= HARMFUL
    for behaviour in behaviours:
        t, a = BEHAVIOUR_EFFECT[behaviour]
        trust_change += t
        agitation_change += a

    # Trust is slow to build and quick to lose
    trust = clamp(state.trust + min(trust_change, 12))
    agitation = clamp(state.agitation + agitation_change)
    harmful = bool(behaviours & HARMFUL) or analysis.tone in ("rushed", "forceful")

    revealed = list(state.revealed)
    if "asked_why" in behaviours and not harmful and trust >= 40:
        for concern in CONCERNS:
            if concern not in revealed:
                revealed.append(concern)
                break

    # A worry counts as eased only if the student offered something for it, kindly
    eased = list(state.eased)
    if not harmful:
        eased += sorted(b for b in behaviours if b.startswith("eased_") and b not in eased)

    consulted = behaviours & {"asked_permission", "offered_choice"}
    if harmful or agitation >= 60 or trust < 45:
        stance = "refusing"
    elif trust >= 68 and agitation <= 40 and eased and (consulted or state.stance == "agreeing"):
        stance = "agreeing"
    else:
        stance = "wavering"

    return State(trust=trust, agitation=agitation, revealed=revealed, eased=eased, stance=stance)