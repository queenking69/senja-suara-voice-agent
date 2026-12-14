// Scripted call simulator: same brain as the live phone call, no Twilio
// account needed. Used for the demo video and offline verification.
import { createSession } from "./brain.mjs";

const script = [
  "Halo, status banjir di Kampung Melayu bagaimana?",
  "Tempat mengungsi terdekat di mana?",
  "Kami butuh makanan untuk sepuluh keluarga",
  "Terima kasih",
];

const session = createSession();
console.log(`📞 Senja Suara: ${session.greet()}`);
for (const line of script) {
  console.log(`🧑 Warga: ${line}`);
  console.log(`📞 Senja Suara: ${session.reply(line)}`);
}
console.log(`\nTiket tercatat: ${JSON.stringify(session.state.aidRequest)}`);
