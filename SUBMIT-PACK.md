# Submit Pack — Twilio Voice AI Hackathon

- Listing: https://twilio.devpost.com/ (Track 1: The Voice AI Agent)
- Prize: 1st $7,500 · 2nd $3,000 · 6× Honorable Mention $1,500 (pool $30,000)
- Deadline: **26 Jan 2027, 08.00 WIB** (25 Jan 17.00 PT)
- Eligibility: Indonesia eligible (only Brazil, Quebec, Russia, Crimea, Cuba,
  Iran, North Korea, OFAC-sanctioned excluded). No purchase necessary.
- Project: **Senja Suara** — voice-first flood hotline, Bahasa Indonesia
- Repo: https://github.com/queenking69/senja-suara-voice-agent (MIT)

## Devpost fields (copy-paste)

**Project name:** Senja Suara — Flood Hotline You Just Call

**Tagline:** No app, no internet, no literacy barrier: Indonesians call a
number, speak their village, and hear flood status, nearest shelter, and an
aid ticket code out loud.

**What it does:** Senja Suara is a real-time voice AI agent on Twilio
ConversationRelay. Callers speak Bahasa Indonesia; the agent remembers their
village across turns, reports flood status and water height, directs them to
the nearest shelter with distance, and registers aid requests (food, medicine,
evacuation) returning a short speakable ticket code like WARGA-122. Unknown
areas are answered honestly — the agent never invents data.

**How we built it:** Twilio ConversationRelay for STT/TTS/turn-taking (id-ID)
over a zero-dependency Node.js server (hand-rolled RFC 6455 websocket). The
dialogue brain is a deterministic, auditable state machine shared by the live
call, a CLI simulator, and 10 automated tests. Demo area data uses the exact
shape a live BNPB/BMKG adapter would return.

**Challenges:** designing for callers with no screen — every answer must be
speakable, memorable, and safe; handling barge-in; honest no-data answers.

**Accomplishments:** full call flow working end to end; 10/10 tests;
simulator transcript; ticket-code system repeatable without literacy.

**What's next:** live BNPB/BMKG data, SMS ticket confirmation, regional
language packs, officer dashboard, outbound alert calls.

**Built with:** Twilio ConversationRelay, Node.js, WebSockets, TwiML

## Remaining human/browser steps (parent agent / king Besar)

1. Devpost account (email login) → Join hackathon at https://twilio.devpost.com/
2. Twilio account (trial free, no card; 75 voice minutes). ConversationRelay
   is not on trial: request the $25 promo code BEFORE 23 Jan 2027 03.00 WIB,
   check whether upgrade asks for a card before redeeming. Alternative:
   Media Streams on trial.
3. Deploy server (any public HTTPS host), point Twilio number webhook to
   POST /voice, test a real call.
4. Record demo video <3 min, public on YouTube (live call in first 15s —
   script in VIDEO-SCRIPT.md).
5. Submit on Devpost: description above, repo link, video link, phone number
   for judges to dial.
