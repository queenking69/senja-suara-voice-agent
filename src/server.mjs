// Senja Suara server: Twilio Voice webhook + ConversationRelay websocket.
// Twilio does speech-to-text, text-to-speech and turn-taking on the live
// call; this server only exchanges text turns with the dialogue brain.
//
//   POST /voice   -> TwiML that connects the call to ConversationRelay
//   WS   /relay   -> ConversationRelay messages {type:"prompt", voicePrompt}
//                    answered with {type:"text", token, last:true}
//   GET  /health  -> {ok:true}
//
// Env: PORT (default 8080), PUBLIC_WSS_URL (e.g. wss://your-host/relay),
//      TWILIO_VOICE (optional TTS voice id), LANGUAGE (default id-ID).

import http from "node:http";
import { createSession } from "./brain.mjs";

const PORT = Number(process.env.PORT || 8080);
const LANGUAGE = process.env.LANGUAGE || "id-ID";

export function twiml(host) {
  const wss = process.env.PUBLIC_WSS_URL || `wss://${host}/relay`;
  const voice = process.env.TWILIO_VOICE ? ` voice="${process.env.TWILIO_VOICE}"` : "";
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Connect>
    <ConversationRelay url="${wss}" language="${LANGUAGE}"${voice}
      welcomeGreeting="Halo, ini Senja Suara, hotline info banjir. Sebutkan nama kampung Anda, atau bilang status, tempat mengungsi, atau minta bantuan." />
  </Connect>
</Response>`;
}

export function handleRelayMessage(session, raw) {
  let msg;
  try { msg = JSON.parse(raw); } catch { return null; }
  if (msg.type === "setup") return null; // call metadata; greeting is in TwiML
  if (msg.type === "prompt" && typeof msg.voicePrompt === "string") {
    return JSON.stringify({ type: "text", token: session.reply(msg.voicePrompt), last: true });
  }
  if (msg.type === "interrupt") return null; // caller barged in; next prompt follows
  return null;
}

const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(JSON.stringify({ ok: true, service: "senja-suara" }));
  }
  if (req.url === "/voice" && (req.method === "POST" || req.method === "GET")) {
    res.writeHead(200, { "content-type": "text/xml" });
    return res.end(twiml(req.headers.host || "localhost"));
  }
  res.writeHead(404, { "content-type": "text/plain" });
  res.end("not found");
});

// Minimal RFC 6455 text-frame websocket: enough for ConversationRelay's
// JSON text messages, zero dependencies to install or audit.
import crypto from "node:crypto";

function encodeFrame(text) {
  const payload = Buffer.from(text);
  const len = payload.length;
  let header;
  if (len < 126) { header = Buffer.from([0x81, len]); }
  else if (len < 65536) { header = Buffer.alloc(4); header[0] = 0x81; header[1] = 126; header.writeUInt16BE(len, 2); }
  else { header = Buffer.alloc(10); header[0] = 0x81; header[1] = 127; header.writeBigUInt64BE(BigInt(len), 2); }
  return Buffer.concat([header, payload]);
}

function decodeFrames(buffer) {
  const messages = [];
  let offset = 0;
  while (buffer.length - offset >= 2) {
    const opcode = buffer[offset] & 0x0f;
    const masked = (buffer[offset + 1] & 0x80) !== 0;
    let len = buffer[offset + 1] & 0x7f;
    let pos = offset + 2;
    if (len === 126) { if (buffer.length - pos < 2) break; len = buffer.readUInt16BE(pos); pos += 2; }
    else if (len === 127) { if (buffer.length - pos < 8) break; len = Number(buffer.readBigUInt64BE(pos)); pos += 8; }
    let mask = null;
    if (masked) { if (buffer.length - pos < 4) break; mask = buffer.subarray(pos, pos + 4); pos += 4; }
    if (buffer.length - pos < len) break;
    const payload = Buffer.from(buffer.subarray(pos, pos + len));
    if (mask) for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];
    messages.push({ opcode, payload });
    offset = pos + len;
  }
  return { messages, rest: buffer.subarray(offset) };
}

server.on("upgrade", (req, socket) => {
  if (req.url !== "/relay") return socket.destroy();
  const key = req.headers["sec-websocket-key"];
  if (!key) return socket.destroy();
  const accept = crypto.createHash("sha1")
    .update(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64");
  socket.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\n"
    + `Connection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  const session = createSession();
  let buffer = Buffer.alloc(0);
  socket.on("data", (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    const { messages, rest } = decodeFrames(buffer);
    buffer = rest;
    for (const { opcode, payload } of messages) {
      if (opcode === 0x8) return socket.end();          // close
      if (opcode === 0x9) { socket.write(Buffer.from([0x8a, 0])); continue; } // ping->pong
      if (opcode !== 0x1) continue;                      // text only
      const out = handleRelayMessage(session, payload.toString("utf8"));
      if (out) socket.write(encodeFrame(out));
    }
  });
  socket.on("error", () => socket.destroy());
});

if (import.meta.url === `file://${process.argv[1]}`) {
  server.listen(PORT, () => console.log(`senja-suara listening on :${PORT}`));
}
export { server, encodeFrame, decodeFrames };
