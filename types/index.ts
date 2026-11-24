// ============================================================
// Tipe data bersama Frontend <-> Apps Script
// ============================================================

export type StatusSiswa = "belum" | "voting" | "sudah_vote";
export type KategoriPemilih = "siswa" | "guru";

export interface Siswa {
  nis: string;
  nama: string;
  kelas: string;
  peran?: "siswa" | "guru";
  status: StatusSiswa;
  token: string;
  lastLogin: string;
}

export interface Calon {
  id: string;
  noUrut: string;
  namaCalon: string;
  namaWakil: string;
  posterUrl: string;
  visiMisi: string;
}

export interface RekapItem {
  calonId: string;
  noUrut: string;
  nama: string;
  suara: number;
}

export interface Rekap {
  items: RekapItem[];
  totalDpt: number;
  totalSuara: number;
  persentase: number;
  totalSiswa?: number;
  suaraSiswa?: number;
  totalGuru?: number;
  suaraGuru?: number;
  updatedAt: string;
}

export interface BelumVote {
  nis: string;
  nama: string;
  kelas: string;
  peran?: "siswa" | "guru";
  status: StatusSiswa;
}

export interface LogEntry {
  timestamp: string;
  nis: string;
  aksi: string;
  detail: string;
}

export interface LoginPemilihResult {
  nis: string;
  nama: string;
  kelas: string;
  peran?: "siswa" | "guru";
  token: string;
  expiresAt: number;
}

export interface SubmitVoteResult {
  calonId: string;
  noUrut: string;
  nama: string;
}

export interface AdminLoginResult {
  sid: string;
  username: string;
  expiresAt: number;
}

/** Envelope standar semua respons Apps Script dan route handler Next. */
export interface ApiResponse<T> {
  ok: boolean;
  data?: T;
  error?: ApiErrorBody;
}

export interface ApiErrorBody {
  code: string;
  message: string;
}

/** Kode error yang ditangani khusus oleh UI. */
export type ApiErrorCode =
  | "VALIDASI"
  | "NIS_TIDAK_ADA"
  | "SUDAH_VOTE"
  | "SESI_AKTIF"
  | "SESI_NYANGKUT"
  | "TOKEN_INVALID"
  | "SIBUK"
  | "CALON_INVALID"
  | "ADMIN_INVALID"
  | "ADMIN_SUDAH_VOTE"
  | "TIMEOUT"
  | "SERVER";

/** Isi cookie voter (httpOnly, ditandatangani HMAC). Token asli tidak pernah ke JS. */
export interface VoterSession {
  nis: string;
  nama: string;
  peran?: "siswa" | "guru";
  token: string;
  exp: number;
}

/** Isi cookie admin (httpOnly, ditandatangani HMAC). */
export interface AdminSession {
  sid: string;
  username: string;
  exp: number;
}

/** Bukti suara untuk halaman /thanks (httpOnly, ditandatangani HMAC). */
export interface VoteReceipt {
  nis: string;
  nama: string;
  peran?: "siswa" | "guru";
  noUrut: string;
  namaPasangan: string;
  exp: number;
}

export type AppsScriptAction =
  | "loginPemilih"
  | "getCalon"
  | "submitVote"
  | "loginAdmin"
  | "getRekap"
  | "getDaftarBelumVote"
  | "getLog"
  | "resetStatusVote"
  | "refreshCache"
  | "cekSesi"
  | "health";

