/**
 * Mock Apps Script untuk simulasi lokal (Siswa NIS + Guru Nama/NIP).
 */
import http from "node:http";

const PORT = Number(process.env.MOCK_PORT || 4100);
const SESS_MS = 15 * 60 * 1000;

const NAMA_SISWA = [
  "Ahmad Fauzi", "Siti Nurhaliza", "Muhamad Rafi", "Dewi Anggraini", "Rizky Ramadhan",
  "Andi Pratama", "Putri Maharani", "Budi Santoso", "Nadia Putri", "Farhan Maulana",
];

const NAMA_GURU = [
  { nip: "19750101", nama: "Drs. H. Mulyadi, M.Pd", jabatan: "Guru Bahasa Indonesia" },
  { nip: "19820512", nama: "Siti Rahmawati, S.Kom", jabatan: "Guru RPL" },
  { nip: "19900320", nama: "Budi Setiawan, S.Pd", jabatan: "Guru Olahraga" },
];

let siswa;
let guru;
let suara;
let log;
let adminSid;
const tokenMap = new Map();

const calon = [
  {
    id: "C01", noUrut: "01", namaCalon: "Andi Pratama", namaWakil: "Siti Aminah",
    posterUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80",
    visiMisi: "Mewujudkan OSIS SMK Bogor yang transparan, kreatif, dan berintegritas tinggi.",
  },
  {
    id: "C02", noUrut: "02", namaCalon: "Rizky Ramadhan", namaWakil: "Dewi Lestari",
    posterUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
    visiMisi: "Sinergi nyata membangun prestasi, kebersamaan, dan kepemimpinan generasi juara.",
  },
];

function reset() {
  siswa = new Map(NAMA_SISWA.map((nama, i) => {
    const nis = String(2026001 + i);
    return [nis, { nis, nama, kelas: `XII RPL ${(i % 2) + 1}`, peran: "siswa", status: "belum", token: "" }];
  }));
  guru = new Map(NAMA_GURU.map((g) => {
    return [g.nama.toLowerCase(), { nis: g.nip, nama: g.nama, kelas: g.jabatan, peran: "guru", status: "belum", token: "" }];
  }));
  suara = [];
  log = [];
  adminSid = null;
  tokenMap.clear();
}

function addLog(nis, aksi, detail) {
  log.push({ timestamp: new Date().toISOString(), nis, aksi, detail });
}

const ok = (data) => ({ ok: true, data });
const fail = (code, message) => ({ ok: false, error: { code, message } });
const s = (v) => (v === undefined || v === null ? "" : String(v).trim());

function handle(b) {
  switch (b.action) {
    case "health":
      return ok({ time: new Date().toISOString(), mode: "mock", ready: true });

    case "getCalon":
      return ok(calon);

    case "loginPemilih": {
      const input = s(b.nis);
      const peran = b.peran === "guru" ? "guru" : "siswa";
      let rec;

      if (peran === "siswa") {
        rec = siswa.get(input);
        if (!rec) return fail("NIS_TIDAK_ADA", "NIS siswa tidak terdaftar dalam DPT SMK Bogor.");
      } else {
        // Cek guru berdasarkan nama atau NIP
        const namaLower = input.toLowerCase();
        rec = guru.get(namaLower) || [...guru.values()].find((g) => g.nis === input || g.nama.toLowerCase().includes(namaLower));
        // Auto register guru jika nama baru dimasukkan
        if (!rec) {
          rec = { nis: `GURU-${Date.now().toString().slice(-4)}`, nama: input, kelas: "Dewan Guru", peran: "guru", status: "belum", token: "" };
          guru.set(namaLower, rec);
        }
      }

      if (rec.status === "sudah_vote") return fail("SUDAH_VOTE", "Anda telah menggunakan hak pilih.");
      if (rec.status === "voting") {
        const live = tokenMap.get(rec.token);
        if (live && live.exp > Date.now()) return fail("SESI_AKTIF", "Sesi masih aktif di perangkat lain.");
        rec.status = "belum";
        rec.token = "";
        return fail("SESI_NYANGKUT", "Sesi sebelumnya terputus. Klik Masuk sekali lagi.");
      }

      const token = globalThis.crypto.randomUUID();
      tokenMap.set(token, { nis: rec.nis, peran, exp: Date.now() + SESS_MS });
      rec.status = "voting";
      rec.token = token;
      addLog(rec.nis, "login", `peran=${peran}`);
      return ok({ nis: rec.nis, nama: rec.nama, kelas: rec.kelas, peran: rec.peran, token, expiresAt: Date.now() + SESS_MS });
    }

    case "cekSesi": {
      const live = tokenMap.get(s(b.token));
      const nis = s(b.nis);
      const allPemilih = [...siswa.values(), ...guru.values()];
      const rec = allPemilih.find((p) => p.nis === nis);
      if (!live || live.exp <= Date.now() || !rec || rec.status !== "voting" || rec.token !== s(b.token)) {
        return fail("TOKEN_INVALID", "Sesi pemilih sudah berakhir.");
      }
      return ok({ nis: rec.nis, nama: rec.nama, kelas: rec.kelas, peran: rec.peran });
    }

    case "submitVote": {
      const nis = s(b.nis);
      const token = s(b.token);
      const calonId = s(b.calonId);
      const live = tokenMap.get(token);
      const allPemilih = [...siswa.values(), ...guru.values()];
      const rec = allPemilih.find((p) => p.nis === nis);

      if (!live || live.exp <= Date.now() || !rec || rec.token !== token || rec.status !== "voting") {
        return fail("TOKEN_INVALID", "Sesi berakhir. Silakan masuk lagi.");
      }
      const pilihan = calon.find((c) => c.id === calonId);
      if (!pilihan) return fail("CALON_INVALID", "Calon tidak ditemukan.");
      if (suara.some((x) => x.nis === nis)) return fail("SUDAH_VOTE", "Suara sudah tercatat.");

      suara.push({ nis, calonId, peran: rec.peran });
      rec.status = "sudah_vote";
      rec.token = "";
      tokenMap.delete(token);
      addLog(nis, "vote", `calon=${calonId}`);
      return ok({
        calonId,
        noUrut: pilihan.noUrut,
        nama: `${pilihan.namaCalon} & ${pilihan.namaWakil}`,
      });
    }

    case "loginAdmin":
      if (s(b.user) === "admin" && s(b.pass) === "admin123") {
        adminSid = globalThis.crypto.randomUUID();
        addLog("-", "login_admin", "user=admin");
        return ok({ sid: adminSid, username: "admin", expiresAt: Date.now() + 3600000 });
      }
      return fail("ADMIN_INVALID", "Username atau password salah.");

    case "getRekap": {
      if (!b.adminSid || b.adminSid !== adminSid) return fail("ADMIN_INVALID", "Sesi admin habis.");
      const items = calon.map((c) => ({
        calonId: c.id, noUrut: c.noUrut,
        nama: `${c.namaCalon} & ${c.namaWakil}`,
        suara: suara.filter((x) => x.calonId === c.id).length,
      }));
      const totalSuara = suara.length;
      const totalDpt = siswa.size + guru.size;
      return ok({
        items,
        totalDpt,
        totalSuara,
        persentase: totalDpt ? Math.round((totalSuara / totalDpt) * 1000) / 10 : 0,
        totalSiswa: siswa.size,
        suaraSiswa: suara.filter((x) => x.peran !== "guru").length,
        totalGuru: guru.size,
        suaraGuru: suara.filter((x) => x.peran === "guru").length,
        updatedAt: new Date().toISOString(),
      });
    }

    case "getDaftarBelumVote": {
      if (!b.adminSid || b.adminSid !== adminSid) return fail("ADMIN_INVALID", "Sesi admin habis.");
      const all = [...siswa.values(), ...guru.values()];
      return ok(all.filter((x) => x.status !== "sudah_vote").map(({ nis, nama, kelas, peran, status }) => ({ nis, nama, kelas, peran, status })));
    }

    case "getLog":
      if (!b.adminSid || b.adminSid !== adminSid) return fail("ADMIN_INVALID", "Sesi admin habis.");
      return ok([...log].reverse().slice(0, 50));

    case "resetStatusVote": {
      if (!b.adminSid || b.adminSid !== adminSid) return fail("ADMIN_INVALID", "Sesi admin habis.");
      const all = [...siswa.values(), ...guru.values()];
      const rec = all.find((p) => p.nis === s(b.nis));
      if (!rec) return fail("NIS_TIDAK_ADA", "Data tidak ditemukan.");
      suara = suara.filter((x) => x.nis !== rec.nis);
      if (rec.token) tokenMap.delete(rec.token);
      rec.status = "belum";
      rec.token = "";
      addLog(rec.nis, "admin_reset", `oleh=${s(b.admin) || "admin"}`);
      return ok({ nis: rec.nis, status: "belum", suaraDihapus: 1 });
    }

    case "refreshCache":
      return ok({ at: new Date().toISOString() });

    default:
      return fail("VALIDASI", `Action tidak dikenal: ${s(b.action)}`);
  }
}

reset();

http.createServer((req, res) => {
  if (req.url === "/reset" && req.method === "POST") {
    reset();
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(ok({ reset: true })));
    return;
  }
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    let b = {};
    try { b = JSON.parse(body); } catch { /* ignore */ }
    const result = handle(b);
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(result));
  });
}).listen(PORT, "127.0.0.1", () => {
  console.log(`Mock Apps Script siap di http://127.0.0.1:${PORT}/exec`);
});
