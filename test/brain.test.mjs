import test from "node:test";
import assert from "node:assert/strict";
import { createSession, findArea, ticketCode } from "../src/brain.mjs";
import { twiml, handleRelayMessage, encodeFrame, decodeFrames } from "../src/server.mjs";

test("greets and asks for the village", () => {
  const s = createSession();
  assert.match(s.greet(), /Senja Suara/);
  assert.match(s.reply("halo"), /kampung/i);
});

test("reports flood status for a named area", () => {
  const s = createSession();
  const out = s.reply("status banjir di Kampung Melayu bagaimana?");
  assert.match(out, /Kampung Melayu/);
  assert.match(out, /65 sentimeter/);
  assert.match(out, /SDN Kampung Melayu 01/);
});

test("remembers the area across turns for shelter lookup", () => {
  const s = createSession();
  s.reply("saya di Kebon Pala");
  const out = s.reply("tempat mengungsi terdekat di mana?");
  assert.match(out, /SMPN 62/);
  assert.match(out, /sekarang/i); // bahaya status urges immediate evacuation
});

test("registers an aid request with a speakable ticket code", () => {
  const s = createSession({ now: () => new Date("2026-12-14T16:00:00Z") });
  s.reply("saya di Bidara Cina");
  const out = s.reply("kami butuh makanan");
  assert.match(out, /makanan/);
  assert.match(out, /[A-Z]+-\d{3}/);
  assert.equal(s.state.aidRequest.area, "Bidara Cina");
});

test("asks for the area before registering aid", () => {
  const s = createSession();
  assert.match(s.reply("tolong, butuh bantuan"), /kampung mana/i);
});

test("unknown area is handled honestly, no invented data", () => {
  const s = createSession();
  assert.match(s.reply("status banjir di Atlantis"), /belum ada di data/i);
  assert.equal(findArea("atlantis"), null);
});

test("ticket codes are stable for the same seed", () => {
  assert.equal(ticketCode("a|b"), ticketCode("a|b"));
  assert.notEqual(ticketCode("a|b"), ticketCode("a|c"));
});

test("TwiML connects the call to ConversationRelay", () => {
  const xml = twiml("example.com");
  assert.match(xml, /ConversationRelay/);
  assert.match(xml, /wss:\/\/example\.com\/relay/);
  assert.match(xml, /id-ID/);
});

test("relay prompt in, spoken text out", () => {
  const s = createSession();
  const out = JSON.parse(handleRelayMessage(s,
    JSON.stringify({ type: "prompt", voicePrompt: "status banjir Cawang" })));
  assert.equal(out.type, "text");
  assert.equal(out.last, true);
  assert.match(out.token, /Cawang/);
  assert.equal(handleRelayMessage(s, "not json"), null);
  assert.equal(handleRelayMessage(s, JSON.stringify({ type: "setup" })), null);
});

test("websocket text frames round-trip, masked and unmasked", () => {
  const plain = encodeFrame("halo");
  const { messages } = decodeFrames(plain);
  assert.equal(messages[0].payload.toString(), "halo");

  const payload = Buffer.from("status");
  const mask = Buffer.from([1, 2, 3, 4]);
  const masked = Buffer.concat([
    Buffer.from([0x81, 0x80 | payload.length]), mask,
    Buffer.from(payload.map((b, i) => b ^ mask[i % 4])),
  ]);
  assert.equal(decodeFrames(masked).messages[0].payload.toString(), "status");
});
