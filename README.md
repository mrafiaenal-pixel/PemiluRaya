# Pemilu Raya OSIS — SMK Bogor

E-voting pemilu OSIS: **Next.js 14 App Router + TypeScript + Tailwind** di Vercel, backend gratis **Google Apps Script + Google Sheets**. Prototype diubah menjadi sistem siap produksi: 1 NIS = 1 suara, sesi 15 menit, token divalidasi Apps Script, rekap dari cache, lock saat vote, log semua aksi.

---

## 1. Struktur folder

```
pemiluRaya/
├── app/
│   ├── api/
│   │   ├── session/{login,logout,status}/route.ts   # cookie voter httpOnly
│   │   ├── admin/{login,logout,rekap,belum-vote,log,reset}/route.ts
│   │   ├── calon/route.ts
│   │   └── vote/route.ts
│   ├── admin/login/page.tsx      # /admin/login
│   ├── admin/page.tsx            # /admin (chart + tabel + log)
│   ├── thanks/page.tsx           # /thanks (terkunci)
│   ├── vote/page.tsx             # /vote (guard token)
│   ├── globals.css
│   └── layout.tsx
├── components/
│   ├── ui/{alert,confirm-dialog}.tsx
│   ├── admin-chart.tsx           # recharts
│   ├── admin-dashboard.tsx
│   ├── admin-login-form.tsx
│   ├── calon-card.tsx
│   ├── login-form.tsx
│   ├── logout-button.tsx
│   ├── site-header.tsx
│   ├── swr-provider.tsx
│   └── vote-grid.tsx
├── lib/{api,auth,route-response,server-auth,utils}.ts
├── types/index.ts
├── apps-script/
│   ├── Code.gs                   # seluruh backend
│   ├── contoh-siswa.csv
│   └── contoh-calon.csv
├── scripts/load-test.mjs
├── middleware.ts
├── .env.local.example
└── README.md
```

---

## 2. Deploy Google Apps Script (gratis)

### 2.1 Buat Spreadsheet

1. Buat Google Spreadsheet baru bernama **`DB Pemilu Raya OSIS SMK Bogor`**.
2. Buka **Extensions → Apps Script**, hapus isi `Code.gs`, paste seluruh isi `apps-script/Code.gs`, simpan.
3. Di Apps Script: **Project Settings → Script properties**, tambahkan:
   - `SPREADSHEET_ID` = ID spreadsheet (bagian URL antara `/d/` dan `/edit`).
4. Jalankan fungsi **`initSheets`** sekali dari editor (pilih fungsi → Run). Akan dibuat 6 sheet: `Siswa`, `Calon`, `Suara`, `Admin`, `Log`, `Rekap`, plus admin default `admin` / `admin123`.
5. **Segera ganti password**: jalankan `gantiPasswordAdmin("admin", "password-kuat-anda")` di editor, lalu hapus fungsi tersebut jika ingin.

### 2.2 Isi data

- Tempelkan isi `apps-script/contoh-siswa.csv` ke sheet **Siswa** (kolom Status kosong akan dianggap `belum`).
- Tempelkan `contoh-calon.csv` ke sheet **Calon** (2 pasangan sesuai prototype). Kolom `PosterURL` boleh kosong; kartu akan menampilkan inisial. Isi dengan URL gambar publik jika ada poster.
- Format `ID` calon bebas (`C01`, `C02`, ...), dipakai sebagai `calonId`.
- Opsi keamanan tambahan di sheet **Suara**: Data → Data validation → kolom B, *Custom formula* `=COUNTIF($B$2:$B;B2)=1` agar duplikat NIS ditolak juga di level sheet.

### 2.3 Deploy Web App

1. **Deploy → New deployment → Web app**.
2. Execute as: **Me**. Who has access: **Anyone**.
3. Copy URL `https://script.google.com/macros/s/.../exec` → simpan untuk `.env.local`.
4. Setiap kali mengubah `Code.gs`, buat **New deployment** lagi dan perbarui URL di Vercel (URL lama tetap aktif sampai dinonaktifkan).

### 2.4 Trigger autoExpire 10 menit

1. Di Apps Script: **Triggers** (ikon jam) → **Add trigger**.
2. Fungsi: **`autoExpireSessions`**, deployment: Head, event source: **Time-driven**, type: **Minutes timer**, interval: **Every 10 minutes**.
3. Trigger ini: mengembalikan siswa dengan sesi >15 menit ke `belum`, menghapus token, menulis buffer `Log` ke sheet, dan menyinkronkan counter rekap ke sheet `Rekap`.

> Jika data Siswa/Calon diubah manual setelah cache terbentuk (6 jam), jalankan `initSheets()` lagi atau panggil endpoint `refreshCache` dengan `adminSid` untuk rebuild cache segera.

---

## 3. Jalankan frontend lokal

```bash
npm install
cp .env.local.example .env.local
```

Isi `.env.local`:

```env
NEXT_PUBLIC_APPS_SCRIPT_URL=https://script.google.com/macros/s/.../exec
SESSION_SECRET=string-acak-panjang-minimal-32-karakter
NEXT_PUBLIC_ADMIN_CONTACT=https://wa.me/6281234567890
```

```bash
npm run dev       # http://localhost:3000
npm run typecheck # pastikan TS strict lolos
```

Halaman: `/` login · `/vote` bilik suara · `/thanks` sukses · `/admin/login` · `/admin`.

---

## 4. Deploy ke Vercel (free)

1. Push folder ke GitHub (atau import langsung).
2. Vercel → **Add New → Project** → pilih repo → framework terdeteksi **Next.js**.
3. Environment Variables (Production & Preview):
   - `NEXT_PUBLIC_APPS_SCRIPT_URL`
   - `SESSION_SECRET`
   - `NEXT_PUBLIC_ADMIN_CONTACT` (opsional)
4. Deploy. Pastikan build sukses, lalu buka URL Vercel dan coba login dengan salah satu NIS contoh.

> `NEXT_PUBLIC_APPS_SCRIPT_URL` sengaja public: Web App memang URL publik. Keamanan ada pada token UUID ber-TTL 15 menit yang **hanya tersimpan di cookie httpOnly** dan divalidasi Apps Script. Browser tidak pernah melihat token mentah.

---

## 5. Alur keamanan singkat

| Hal | Implementasi |
|---|---|
| 1 NIS = 1 suara | Status `sudah_vote` + text finder unik NIS di `Suara` + lock saat submit |
| Login sekali | Status `voting` + token di CacheService TTL 15m, lock 5s |
| Sesi nyangkut | Error `SESI_NYANGKUT` (auto-heal, user klik lagi) + trigger 10m |
| Token | httpOnly + HMAC signed cookie; validasi ulang di Apps Script (`cekSesi`) |
| Back setelah vote | Cookie voter dihapus saat suara sukses; middleware + guard server menolak `/vote` |
| Admin | SHA256 + session cache 1 jam, `adminSid` ikut divalidasi tiap endpoint admin |
| Rekap chart | Counter CacheService, bukan `COUNT` sheet; sheet `Rekap` hanya hasil sinkronisasi |
| Log | `login`, `vote`, `session_expired`, `admin_reset`, `login_admin` → buffer → sheet via trigger |

Retry: `getCalon`/rekap memakai SWR (`errorRetryCount: 3`, jeda 2 detik, `dedupingInterval` 5 menit, `revalidateOnMount: false` untuk calon). Submit vote retry 3× jeda 2 detik bila Apps Script membalas `SIBUK`.

---

## 6. Load test 20 pemilih bersamaan

Pastikan frontend sudah jalan (lokal atau Vercel) dan ada minimal 20 NIS di Sheet `Siswa` dengan status `belum`.

```bash
BASE_URL=http://localhost:3000 \
CALON_ID=C01 \
CONCURRENCY=20 \
NIS_LIST=2026001,2026002,2026003,2026004,2026005,2026006,2026007,2026008,2026009,2026010,2026011,2026012,2026013,2026014,2026015,2026016,2026017,2026018,2026019,2026020 \
node scripts/load-test.mjs
```

Script akan:
1. Menembak 20 `/api/session/login` secara paralel (menguji lock login).
2. Menyimpan cookie httpOnly dari response dan menembak 20 `/api/vote` paralel.
3. Menghitung **p50/p95 latency**; target `< 1500 ms` per request.
4. Melaporkan jumlah suara berhasil dan detail error (`SIBUK`, dll).

Untuk mengulang test, reset NIS lewat tombol **Konfirmasi Urgent** di dashboard admin, atau jalankan `initSheets()` untuk rebuild. Jangan lupa kosongkan sheet `Suara` bila ingin test dari nol.

**Tips:** Apps Script gratis punya kuota harian; 20 user bersamaan aman. Jika p95 masih tinggi, perbesar `dedupingInterval` SWR dan hindari membuka `/admin` terlalu sering saat voting berlangsung.

---

## 7. Endpoint Apps Script (ringkas)

Semua via `POST` body `{ "action": "...", ... }` → `{ "ok": true, "data": ... }` atau `{ "ok": false, "error": { "code", "message" } }`.

| Action | Param | Catatan |
|---|---|---|
| `loginPemilih` | `nis` | Tolak NIS tak ada / sudah vote / sesi aktif; auto-heal sesi nyangkut |
| `cekSesi` | `nis, token` | Validasi token aktif (dipakai guard `/vote`) |
| `getCalon` | – | Dari cache 6 jam |
| `submitVote` | `nis, token, calonId` | `tryLock(5000)` + append + counter cache; error `SIBUK` |
| `loginAdmin` | `user, pass` | SHA256 + session cache 1 jam |
| `getRekap` | `adminSid` | Counter cache + DPT + partisipasi |
| `getDaftarBelumVote` | `adminSid` | Dari index cache siswa |
| `getLog` | `adminSid` | Buffer + 100 baris terakhir |
| `resetStatusVote` | `adminSid, nis, admin` | Hapus suara terkait, reset status, log |
| `refreshCache` | `adminSid` | Rebuild index dari sheet |
| `health` | – | Cek koneksi |

`GET` ke Web App mengembalikan health; `GET ?action=getCalon` mengembalikan daftar calon (handy untuk debug).
