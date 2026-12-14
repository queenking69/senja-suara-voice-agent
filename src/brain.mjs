// Senja Suara — deterministic dialogue brain for a voice-first disaster hotline.
// No LLM key required: the same brain runs in the phone call, the CLI
// simulator, and the tests, so behaviour is auditable end to end.
// A real deployment swaps DEMO_AREAS for a live BNPB/BMKG adapter that
// returns the same shape; the conversation logic does not change.

export const DEMO_AREAS = [
  { name: "Kampung Melayu", aliases: ["kampung melayu", "melayu"], status: "siaga", waterCm: 65,
    shelter: "SDN Kampung Melayu 01", shelterDistanceKm: 0.8, aidPost: "Posko RW 04" },
  { name: "Bidara Cina", aliases: ["bidara cina", "bidara"], status: "waspada", waterCm: 30,
    shelter: "GOR Otista", shelterDistanceKm: 1.6, aidPost: "Posko RW 07" },
  { name: "Cawang", aliases: ["cawang"], status: "aman", waterCm: 8,
    shelter: "Masjid Al-Ikhlas Cawang", shelterDistanceKm: 1.1, aidPost: "Posko RW 02" },
  { name: "Kebon Pala", aliases: ["kebon pala", "pala"], status: "bahaya", waterCm: 120,
    shelter: "SMPN 62 Jakarta", shelterDistanceKm: 2.3, aidPost: "Posko RW 09" },
];

const STATUS_ID = {
  aman: "aman, belum ada genangan berarti",
  waspada: "waspada, air mulai naik",
  siaga: "siaga, air sudah masuk jalan dan sebagian rumah",
  bahaya: "bahaya, segera mengungsi ke tempat yang lebih tinggi",
};

export function findArea(text, areas = DEMO_AREAS) {
  const t = ` ${String(text || "").toLowerCase()} `;
  return areas.find((a) => a.aliases.some((alias) => t.includes(alias))) || null;
}

export function ticketCode(seed) {
  // Short, speakable code: callers can repeat it back without a screen.
  let h = 0;
  for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const words = ["SENJA", "PAGI", "SUNGAI", "POSKO", "WARGA", "SIAGA"];
  return `${words[h % words.length]}-${100 + (h % 900)}`;
}

export function createSession({ areas = DEMO_AREAS, now = () => new Date() } = {}) {
  const state = { area: null, aidRequest: null, turns: 0 };

  function greet() {
    return "Halo, ini Senja Suara, hotline info banjir. Sebutkan nama kampung Anda, "
      + "atau bilang: status, tempat mengungsi, atau minta bantuan.";
  }

  function areaReport(area) {
    return `${area.name}: status ${STATUS_ID[area.status]}. Tinggi air tercatat ${area.waterCm} sentimeter. `
      + `Tempat mengungsi terdekat ${area.shelter}, sekitar ${String(area.shelterDistanceKm).replace(".", ",")} kilometer. `
      + `Posko bantuan di ${area.aidPost}.`;
  }

  function reply(input) {
    state.turns += 1;
    const text = String(input || "").toLowerCase().trim();
    const area = findArea(text, areas);
    if (area) state.area = area;

    if (/\b(halo|hai|selamat|assalamualaikum)\b/.test(text) && !area) return greet();

    if (/(bantuan|tolong|minta|butuh|evakuasi|makanan|obat)/.test(text)) {
      if (!state.area) {
        return "Baik, saya catat permintaan bantuan. Di kampung mana Anda berada sekarang?";
      }
      const need = /obat/.test(text) ? "obat-obatan"
        : /makanan|makan/.test(text) ? "makanan"
        : /evakuasi/.test(text) ? "evakuasi" : "bantuan umum";
      const code = ticketCode(`${state.area.name}|${need}|${now().toISOString().slice(0, 13)}`);
      state.aidRequest = { area: state.area.name, need, code };
      return `Permintaan ${need} untuk ${state.area.name} sudah dicatat. Kode tiket Anda ${code}. `
        + `Petugas ${state.area.aidPost} akan menindaklanjuti. Simpan kode ini, dan tetap di tempat yang aman.`;
    }

    if (/(mengungsi|pengungsian|tempat aman|shelter)/.test(text)) {
      if (!state.area) return "Sebutkan dulu nama kampung Anda, nanti saya carikan tempat mengungsi terdekat.";
      return `Untuk ${state.area.name}, tempat mengungsi terdekat adalah ${state.area.shelter}, `
        + `sekitar ${String(state.area.shelterDistanceKm).replace(".", ",")} kilometer dari posko ${state.area.aidPost}. `
        + (state.area.status === "bahaya" || state.area.status === "siaga"
          ? "Jangan menunggu air naik lagi, berangkat sekarang bila aman."
          : "Belum wajib mengungsi, tapi siapkan tas darurat.");
    }

    if (/(status|banjir|air|tinggi|kondisi)/.test(text) || area) {
      if (!state.area) {
        return "Kampung itu belum ada di data demo saya. Coba sebutkan Kampung Melayu, Bidara Cina, Cawang, atau Kebon Pala.";
      }
      return areaReport(state.area)
        + " Mau saya carikan tempat mengungsi, atau catatkan permintaan bantuan?";
    }

    if (/(terima kasih|makasih|sudah|itu saja)/.test(text)) {
      return "Sama-sama. Jaga keselamatan, dan hubungi lagi kapan saja. Senja Suara pamit.";
    }

    return "Maaf, saya belum paham. Anda bisa bilang: status banjir di kampung saya, "
      + "tempat mengungsi, atau minta bantuan. Sebutkan juga nama kampungnya.";
  }

  return { greet, reply, state };
}
