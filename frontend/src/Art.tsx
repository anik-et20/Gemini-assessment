/** Original illustrations: Margaret beside an arched window. */
export type Mood = "relaxed" | "wary" | "upset";

const FACE = {
  relaxed: "M160 155q14-7 28-2M240 155q-14-7-28-2M180 218q20 16 40 0",
  wary: "M160 154l28 5M240 154l-28 5M183 224q17-3 34 0",
  upset: "M160 148l28 13M240 148l-28 13M182 230q18-16 36 0",
};

export function Margaret({ mood, className }: { mood: Mood; className?: string }) {
  const folded = mood !== "relaxed";
  return (
    <svg viewBox="0 0 400 400" className={className} role="img"
      aria-label={`Margaret, an older woman with white hair and glasses, looking ${mood}, beside an arched window`}>
      <path d="M16 370V130a105 105 0 01210 0v240z" fill="#BFE0E6" />
      <circle cx="78" cy="106" r="30" fill="#F6D58E" />
      <path d="M16 292q55-40 110-12t100-6v96H16z" fill="#8FBFA5" />
      <path d="M121 25v345M16 205h210" stroke="#F4F5F4" strokeWidth="6" />
      <path d="M16 370V130a105 105 0 01210 0v240" fill="none" stroke="#F4F5F4" strokeWidth="9" />
      <g transform="translate(36 0)">
        <path d="M80 370c0-90 45-130 120-130s120 40 120 130q-55 24-120 20-65 4-120-20z" fill="#C8788A" />
        <circle cx="200" cy="78" r="36" fill="#E9EEF0" />
        <circle cx="200" cy="164" r="84" fill="#E9EEF0" />
        <ellipse cx="200" cy="178" rx="65" ry="74" fill="#EBC0A4" />
        <path d="M134 160c10-56 120-68 134 0-36-8-54-24-62-36-14 22-42 34-72 36z" fill="#E9EEF0" />
        <g fill="none" stroke="#3A2E2A" strokeWidth="4" strokeLinecap="round">
          <circle cx="175" cy="182" r="18" /><circle cx="225" cy="182" r="18" /><path d="M193 180h14" />
          <path d={FACE[mood]} />
        </g>
        <g fill="#3A2E2A"><circle cx="175" cy="183" r="4" /><circle cx="225" cy="183" r="4" /></g>
        <path d={folded ? "M118 322q80 44 164 0M282 320q-82 52-164 2" : "M112 310q30 60 80 58M288 310q-30 60-80 58"}
          fill="none" stroke="#A95A6C" strokeWidth="22" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function MicIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" />
    </svg>
  );
}

export function MorningScene({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 420" role="img" aria-label="Margaret, an older woman with white hair and glasses, sitting beside an arched window in the morning sun" className={className}>
      <path d="M24 370V140a112 112 0 01224 0v230z" fill="#BFE0E6"/>
      <circle cx="92" cy="118" r="34" fill="#F6D58E"/>
      <path d="M24 300q60-44 120-12t104-6v88H24z" fill="#8FBFA5"/>
      <path d="M136 28v342M24 210h224" stroke="#F4F5F4" strokeWidth="7"/>
      <path d="M24 370V140a112 112 0 01224 0v230" fill="none" stroke="#F4F5F4" strokeWidth="10"/>
      <path d="M24 140L248 330v40H150L24 250z" fill="#F6D58E" opacity=".22"/>
      <rect x="150" y="225" width="230" height="195" rx="56" fill="#2F7A73"/>
      <path d="M175 420c0-98 30-138 90-138s90 40 90 138z" fill="#C8788A"/>
      <circle cx="265" cy="124" r="34" fill="#E9EEF0"/>
      <circle cx="265" cy="204" r="76" fill="#E9EEF0"/>
      <ellipse cx="265" cy="217" rx="59" ry="67" fill="#EBC0A4"/>
      <path d="M206 200c10-52 108-62 120 0-32-8-48-22-56-34-14 20-36 32-64 34z" fill="#E9EEF0"/>
      <g fill="none" stroke="#3A2E2A" strokeWidth="4" strokeLinecap="round"><circle cx="242" cy="219" r="16"/><circle cx="288" cy="219" r="16"/><path d="M258 217h14M246 255q19 11 38 0"/></g>
      <g fill="#3A2E2A"><circle cx="242" cy="219" r="4"/><circle cx="288" cy="219" r="4"/></g>
    </svg>
  );
}
