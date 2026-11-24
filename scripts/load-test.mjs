/**
 * Load test 20 pemilih bersamaan (Node 18+).
 * Usage:
 *   BASE_URL=http://localhost:3000 \
 *   NIS_LIST=2026001,2026002,...2026020 \
 *   node scripts/load-test.mjs
 */
const BASE = process.env.BASE_URL || "http://localhost:3000";
const NIS_LIST = (process.env.NIS_LIST || "").split(",").map((s) => s.trim()).filter(Boolean);
const CALON_ID = process.env.CALON_ID || "C01";
const CONCURRENCY = Number(process.env.CONCURRENCY || 20);

if (NIS_LIST.length === 0) {
  console.error("Set NIS_LIST berisi NIS yang terdaftar dan belum vote.");
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function jsonPost(path, body, cookie) {
  const started = performance.now();
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify(body),
  });
  const payload = await res.json();
  return { ms: performance.now() - started, payload, res };
}

async function oneVoter(nis) {
  const out = { nis, ok: false, steps: [] };
  try {
    // Login (server Next sudah retry 3x otomatis bila SIBUK).
    const login = await jsonPost("/api/session/login", { nis });
    out.steps.push({ step: "login", ms: Math.round(login.ms), ok: login.payload.ok, error: login.payload.error?.code });
    if (!login.payload.ok) return out;

    const cookie = (login.res.headers.getSetCookie?.() ?? [])
      .map((c) => c.split(";")[0])
      .join("; ");

    // Vote: retry 3x jeda 2 detik bila SIBUK (sama seperti UI).
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const vote = await jsonPost("/api/vote", { calonId: CALON_ID }, cookie);
      out.steps.push({ step: `vote-${attempt}`, ms: Math.round(vote.ms), ok: vote.payload.ok, error: vote.payload.error?.code });
      if (vote.payload.ok) { out.ok = true; break; }
      if (vote.payload.error?.code === "SIBUK" && attempt < 3) await sleep(2000);
      else break;
    }
  } catch (error) {
    out.steps.push({ step: "network", ok: false, error: String(error) });
  }
  return out;
}

// Jalankan tepat CONCURRENCY worker secara paralel (bukan berurutan).
const start = performance.now();
const hasil = [];
for (let i = 0; i < NIS_LIST.length; i += CONCURRENCY) {
  const batch = NIS_LIST.slice(i, i + CONCURRENCY);
  hasil.push(...(await Promise.all(batch.map(oneVoter))));
}
const total = performance.now() - start;

const latencies = hasil.flatMap((h) => h.steps.map((s) => s.ms)).filter((n) => typeof n === "number").sort((a, b) => a - b);
const pct = (p) => latencies[Math.min(latencies.length - 1, Math.floor(latencies.length * p))] ?? 0;

console.log("\n=== HASIL LOAD TEST ===");
console.log(`Pemilih           : ${hasil.length}`);
console.log(`Berhasil vote     : ${hasil.filter((h) => h.ok).length}`);
console.log(`Gagal             : ${hasil.filter((h) => !h.ok).length}`);
console.log(`Total waktu       : ${Math.round(total)} ms`);
console.log(`Latency p50 / p95 : ${pct(0.5)} ms / ${pct(0.95)} ms (target < 1500 ms)`);

const gagal = hasil.filter((h) => !h.ok);
if (gagal.length) {
  console.log("\nDetail kegagalan:");
  gagal.forEach((h) => console.log(`  ${h.nis}: ${JSON.stringify(h.steps)}`));
}
console.log("");
