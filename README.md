# Senja Suara 📞🌊

**A voice-first flood hotline for Indonesia. No app, no internet, no literacy barrier — just call.**

Built for the [Twilio Voice AI Hackathon](https://twilio.devpost.com/) — Track 1: The Voice AI Agent.

## Why

When floods hit Indonesian neighbourhoods, the people most at risk are often
the least able to use an app: elderly residents, low-literacy households,
families whose phones are basic feature phones or out of data. Official
information lives on websites and social media they cannot reach.

Senja Suara flips that: **the hotline is a phone call.** A resident dials,
speaks their village name in Bahasa Indonesia, and hears — out loud — the
flood status, water height, nearest shelter, and aid post. They can register
an aid request by voice and receive a short, speakable ticket code
(e.g. `WARGA-122`) they can repeat to officers without ever looking at a
screen.

## How it works

```
Caller ──phone──▶ Twilio number ──POST /voice──▶ this server (TwiML)
                                                      │ ConversationRelay
Caller ◀─speech── Twilio (STT + TTS + turn-taking) ◀─▶ WS /relay
                                                      │ text turns
                                              dialogue brain (src/brain.mjs)
```

- **Twilio ConversationRelay** handles real-time speech recognition,
  text-to-speech (`id-ID`) and barge-in/interruption on the live call.
- **The dialogue brain** is a deterministic, auditable state machine: it
  remembers the caller's village across turns, answers status / shelter /
  aid intents, and never invents data — unknown areas are answered honestly.
- **Zero dependencies.** The websocket layer is a minimal RFC 6455
  implementation in `src/server.mjs`; `npm install` installs nothing.
  The same brain runs in the phone call, the CLI simulator, and the tests.
- **Demo data, real shape.** `DEMO_AREAS` is sample data with the exact shape
  a live BNPB/BMKG adapter would return, so going live is a data swap, not a
  rewrite.

## Run it

```bash
node --test            # 10 tests: brain, TwiML, relay protocol, ws frames
node src/simulate.mjs  # scripted call transcript, no Twilio account needed
node src/server.mjs    # webhook + relay server on :8080
```

### Connect a Twilio number

1. Deploy this server anywhere with a public HTTPS/WSS endpoint
   (set `PUBLIC_WSS_URL=wss://your-host/relay` if behind a proxy).
2. In the Twilio Console, set your number's Voice webhook to
   `POST https://your-host/voice`.
3. Call the number and say: *"Status banjir di Kampung Melayu bagaimana?"*

## Example call

> **Senja Suara:** Halo, ini Senja Suara, hotline info banjir. Sebutkan nama kampung Anda…
> **Warga:** Status banjir di Kampung Melayu bagaimana?
> **Senja Suara:** Kampung Melayu: status siaga, air sudah masuk jalan dan sebagian rumah. Tinggi air tercatat 65 sentimeter. Tempat mengungsi terdekat SDN Kampung Melayu 01, sekitar 0,8 kilometer…
> **Warga:** Kami butuh makanan untuk sepuluh keluarga.
> **Senja Suara:** Permintaan makanan untuk Kampung Melayu sudah dicatat. Kode tiket Anda WARGA-122…

## Roadmap

- Live BNPB/BMKG flood data adapter + SMS ticket confirmation via Twilio
- Regional languages (Javanese, Sundanese) voice packs
- Officer dashboard for aid tickets, outbound alert calls to registered villages

## License

MIT — see [LICENSE](LICENSE).
