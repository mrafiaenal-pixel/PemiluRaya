/**
 * PEMILU RAYA OSIS — SMK BOGOR
 * Backend: Apps Script Web App + Google Sheets + CacheService + LockService.
 * Mendukung Pemilih Siswa (NIS) dan Guru/Tendik (Nama/NIP) yang direkap otomatis.
 */

var PROP = PropertiesService.getScriptProperties();
var SPREADSHEET_ID = PROP.getProperty('SPREADSHEET_ID');
var SS = SPREADSHEET_ID
  ? SpreadsheetApp.openById(SPREADSHEET_ID)
  : SpreadsheetApp.getActiveSpreadsheet();
var CACHE = CacheService.getScriptCache();

var TTL = {
  sess: 900,          // sesi voting 15 menit
  admin: 3600,        // sesi admin 1 jam
  data: 21600,        // index siswa, guru, calon, rekap
  log: 21600,         // buffer log
  sessionIndex: 21600 // daftar token aktif
};

var HEADERS = {
  Siswa: ['NIS', 'Nama', 'Kelas', 'Status', 'Token', 'LastLogin'],
  Guru: ['NIP_Nama', 'Nama', 'Jabatan', 'Status', 'Token', 'LastLogin'],
  Calon: ['ID', 'NoUrut', 'NamaCalon', 'NamaWakil', 'PosterURL', 'VisiMisi'],
  Suara: ['Timestamp', 'NIS', 'CalonID', 'Peran'],
  Admin: ['Username', 'PasswordHash'],
  Log: ['Timestamp', 'NIS', 'Aksi', 'Detail'],
  Rekap: ['CalonID', 'NamaCalon', 'Jumlah', 'Diupdate']
};

// ============================================================
// RESPON & UTIL
// ============================================================

function jsonEnvelope(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function success(data) {
  return { ok: true, data: data };
}

function failure(code, message) {
  return { ok: false, error: { code: code, message: message } };
}

function str(v) {
  return v === null || v === undefined ? '' : String(v).trim();
}

function normalizeKey(v) {
  return str(v).toLowerCase().replace(/\s+/g, ' ');
}

function hashPassword(plain) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(plain));
  return bytes.map(function (b) {
    return ('0' + ((b & 0xff).toString(16))).slice(-2);
  }).join('');
}

function nowIso() {
  return new Date().toISOString();
}

function timestampSheet() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
}

function getSheet(name, headers) {
  var sh = SS.getSheetByName(name);
  if (!sh) {
    sh = SS.insertSheet(name);
    sh.appendRow(headers);
  }
  return sh;
}

function readRows(name) {
  var sh = getSheet(name, HEADERS[name]);
  var values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  var head = values[0].map(function (h) { return str(h); });
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var obj = { _row: i + 1 };
    for (var j = 0; j < head.length; j++) {
      if (head[j]) obj[head[j]] = values[i][j];
    }
    var key = str(obj.NIS) || str(obj.NIP_Nama) || str(obj.ID) || str(obj.Username) || str(obj.Timestamp) || str(obj.CalonID);
    if (key) rows.push(obj);
  }
  return rows;
}

function cacheGetJson(key) {
  var raw = CACHE.get(key);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

function cachePutJson(key, obj, ttl) {
  CACHE.put(key, JSON.stringify(obj), ttl);
}

function replaceChunks(prefix, array, chunkSize, ttl) {
  var oldTotal = Number(CACHE.get(prefix + '_count') || 0);
  for (var i = 0; i < oldTotal; i++) CACHE.remove(prefix + '_' + i);
  var num = Math.ceil(array.length / chunkSize);
  for (var c = 0; c < num; c++) {
    var slice = array.slice(c * chunkSize, (c + 1) * chunkSize);
    cachePutJson(prefix + '_' + c, slice, ttl);
  }
  CACHE.put(prefix + '_count', String(num), ttl);
}

function readChunks(prefix) {
  var num = Number(CACHE.get(prefix + '_count') || 0);
  if (!num) return null;
  var out = [];
  for (var i = 0; i < num; i++) {
    var chunk = cacheGetJson(prefix + '_' + i);
    if (chunk) out = out.concat(chunk);
  }
  return out;
}

function normalizeStatus(raw) {
  var s = str(raw).toLowerCase();
  if (s === 'voting') return 'voting';
  if (s === 'sudah_vote' || s === 'sudah') return 'sudah_vote';
  return 'belum';
}

function getCalonRows() {
  return readRows('Calon').map(function (r) {
    return {
      id: str(r.ID),
      noUrut: str(r.NoUrut),
      namaCalon: str(r.NamaCalon),
      namaWakil: str(r.NamaWakil),
      posterUrl: str(r.PosterURL),
      visiMisi: str(r.VisiMisi)
    };
  }).filter(function (c) { return c.id && c.namaCalon; });
}

function getRekapCounter() {
  var counter = cacheGetJson('rekap');
  if (!counter) {
    counter = hitungRekapDariSheet();
    cachePutJson('rekap', counter, TTL.data);
  }
  return counter;
}

function hitungRekapDariSheet() {
  var counter = {};
  getCalonRows().forEach(function (c) { counter[c.id] = 0; });
  readRows('Suara').forEach(function (r) {
    var id = str(r.CalonID);
    if (id) counter[id] = Number(counter[id] || 0) + 1;
  });
  return counter;
}

function rebuildDataCache() {
  var siswa = readRows('Siswa').map(function (r) {
    return {
      nis: str(r.NIS),
      nama: str(r.Nama),
      kelas: str(r.Kelas),
      peran: 'siswa',
      status: normalizeStatus(r.Status),
      token: str(r.Token),
      lastLogin: str(r.LastLogin),
      row: r._row
    };
  }).filter(function (s) { return s.nis; });

  var guru = readRows('Guru').map(function (r) {
    var rawKey = str(r.NIP_Nama) || str(r.Nama);
    return {
      nis: rawKey,
      nama: str(r.Nama) || rawKey,
      kelas: str(r.Jabatan) || 'Dewan Guru',
      peran: 'guru',
      status: normalizeStatus(r.Status),
      token: str(r.Token),
      lastLogin: str(r.LastLogin),
      row: r._row
    };
  }).filter(function (g) { return g.nis; });

  var batch = {};
  var list = [];

  siswa.forEach(function (s) {
    batch['siswa:' + s.nis] = JSON.stringify(s);
    list.push({
      nis: s.nis, nama: s.nama, kelas: s.kelas,
      peran: 'siswa', status: s.status, token: s.token, row: s.row
    });
  });

  guru.forEach(function (g) {
    batch['guru:' + normalizeKey(g.nis)] = JSON.stringify(g);
    if (g.nama && normalizeKey(g.nama) !== normalizeKey(g.nis)) {
      batch['guru:' + normalizeKey(g.nama)] = JSON.stringify(g);
    }
    list.push({
      nis: g.nis, nama: g.nama, kelas: g.kelas,
      peran: 'guru', status: g.status, token: g.token, row: g.row
    });
  });

  var keys = Object.keys(batch);
  for (var i = 0; i < keys.length; i += 50) {
    var slice = {};
    keys.slice(i, i + 50).forEach(function (k) { slice[k] = batch[k]; });
    CACHE.putAll(slice, TTL.data);
  }

  replaceChunks('siswa_list', list, 300, TTL.data);
  CACHE.put('dpt', String(list.length), TTL.data);
  CACHE.put('dpt_siswa', String(siswa.length), TTL.data);
  CACHE.put('dpt_guru', String(guru.length), TTL.data);

  cachePutJson('calon', getCalonRows(), TTL.data);
  cachePutJson('rekap', hitungRekapDariSheet(), TTL.data);
  CACHE.put('data_cache_at', String(Date.now()), TTL.data);
}

function ensureDataCache() {
  if (CACHE.get('data_cache_at')) return;
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (!CACHE.get('data_cache_at')) rebuildDataCache();
  } finally {
    lock.releaseLock();
  }
}

function getPemilih(key, peran) {
  if (peran === 'guru') {
    return cacheGetJson('guru:' + normalizeKey(key));
  }
  return cacheGetJson('siswa:' + str(key));
}

function updatePemilih(rec, status, token) {
  var waktu = timestampSheet();
  var sheetName = rec.peran === 'guru' ? 'Guru' : 'Siswa';
  var sh = getSheet(sheetName, HEADERS[sheetName]);
  sh.getRange(rec.row, 4, 1, 3).setValues([[status, token, waktu]]);

  rec.status = status;
  rec.token = token;
  rec.lastLogin = waktu;

  if (rec.peran === 'guru') {
    CACHE.put('guru:' + normalizeKey(rec.nis), JSON.stringify(rec), TTL.data);
    if (rec.nama) CACHE.put('guru:' + normalizeKey(rec.nama), JSON.stringify(rec), TTL.data);
  } else {
    CACHE.put('siswa:' + rec.nis, JSON.stringify(rec), TTL.data);
  }

  var list = readChunks('siswa_list') || [];
  for (var i = 0; i < list.length; i++) {
    if (list[i].nis === rec.nis && list[i].peran === rec.peran) {
      list[i].status = status;
      list[i].token = token;
      break;
    }
  }
  replaceChunks('siswa_list', list, 300, TTL.data);
}

function getCachedCalon() {
  var list = cacheGetJson('calon');
  if (!list) {
    list = getCalonRows();
    cachePutJson('calon', list, TTL.data);
  }
  return list;
}

function addLog(nis, aksi, detail) {
  var buf = cacheGetJson('log_buffer') || [];
  buf.unshift({ timestamp: nowIso(), nis: str(nis), aksi: str(aksi), detail: str(detail) });
  if (buf.length > 50) buf = buf.slice(0, 50);
  cachePutJson('log_buffer', buf, TTL.log);
}

function getSessionIndex() {
  return cacheGetJson('sess_index') || [];
}

function saveSessionIndex(list) {
  cachePutJson('sess_index', list, TTL.sessionIndex);
}

function removeFromSessionIndex(token) {
  var list = getSessionIndex().filter(function (s) { return s.token !== token; });
  saveSessionIndex(list);
}

function isAdmin(sid) {
  return Boolean(sid && CACHE.get('admin:' + sid));
}

// ============================================================
// ENDPOINT PEMILIH (SISWA & GURU)
// ============================================================

function loginPemilih(b) {
  var nis = str(b.nis);
  var peran = str(b.peran) === 'guru' ? 'guru' : 'siswa';
  var namaInput = str(b.nama) || nis;

  if (peran === 'siswa') {
    if (!/^[A-Za-z0-9._-]{3,30}$/.test(nis)) return failure('VALIDASI', 'NIS siswa tidak valid.');
  } else {
    if (namaInput.length < 3) return failure('VALIDASI', 'Nama guru wajib diisi (minimal 3 karakter).');
  }

  ensureDataCache();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(6000)) return failure('SIBUK', 'Sistem sedang sibuk, silakan coba lagi.');
  try {
    var rec = getPemilih(nis, peran);

    // Jika guru belum ada di sheet Guru, izinkan auto-register oleh panitia (bisa login dan direkap)
    if (!rec && peran === 'guru') {
      var shGuru = getSheet('Guru', HEADERS.Guru);
      var newRow = [nis, namaInput, 'Dewan Guru', 'belum', '', ''];
      shGuru.appendRow(newRow);
      rec = {
        nis: nis,
        nama: namaInput,
        kelas: 'Dewan Guru',
        peran: 'guru',
        status: 'belum',
        token: '',
        lastLogin: '',
        row: shGuru.getLastRow()
      };
      CACHE.put('guru:' + normalizeKey(nis), JSON.stringify(rec), TTL.data);
      CACHE.put('guru:' + normalizeKey(namaInput), JSON.stringify(rec), TTL.data);
      var currentList = readChunks('siswa_list') || [];
      currentList.push({ nis: rec.nis, nama: rec.nama, kelas: rec.kelas, peran: 'guru', status: 'belum', token: '', row: rec.row });
      replaceChunks('siswa_list', currentList, 300, TTL.data);
      addLog(nis, 'auto_register_guru', 'Nama=' + namaInput);
    }

    if (!rec) {
      return failure('NIS_TIDAK_ADA', peran === 'siswa' ? 'NIS tidak terdaftar dalam DPT Siswa.' : 'Data guru tidak ditemukan.');
    }

    if (rec.status === 'sudah_vote') {
      return failure('SUDAH_VOTE', 'Hak pilih untuk data ini sudah digunakan.');
    }

    if (rec.status === 'voting' && rec.token) {
      if (CACHE.get('sess:' + rec.token)) {
        return failure('SESI_AKTIF', 'Sesi pemilihan masih aktif di tab atau perangkat lain.');
      }
      removeFromSessionIndex(rec.token);
      updatePemilih(rec, 'belum', '');
      addLog(nis, 'session_expired', 'auto-heal saat login');
      return failure('SESI_NYANGKUT', 'Sesi sebelumnya terputus. Silakan klik Masuk sekali lagi.');
    }

    var token = Utilities.getUuid();
    var exp = Date.now() + TTL.sess * 1000;
    CACHE.put('sess:' + token, JSON.stringify({ nis: rec.nis, nama: rec.nama, peran: rec.peran, exp: exp }), TTL.sess);

    var idx = getSessionIndex();
    idx.push({ token: token, nis: rec.nis, peran: rec.peran, exp: exp });
    saveSessionIndex(idx);

    updatePemilih(rec, 'voting', token);
    addLog(rec.nis, 'login', 'peran=' + rec.peran + ', token=' + token.substring(0, 8));

    return success({
      nis: rec.nis,
      nama: rec.nama,
      kelas: rec.kelas,
      peran: rec.peran,
      token: token,
      expiresAt: exp
    });
  } finally {
    lock.releaseLock();
  }
}

function cekSesi(b) {
  var nis = str(b.nis);
  var token = str(b.token);
  if (!nis || !token) return failure('TOKEN_INVALID', 'Sesi tidak valid.');
  ensureDataCache();

  var raw = CACHE.get('sess:' + token);
  if (!raw) return failure('TOKEN_INVALID', 'Sesi pemilih sudah berakhir.');
  var ses = JSON.parse(raw);
  if (ses.exp <= Date.now() || ses.nis !== nis) return failure('TOKEN_INVALID', 'Sesi pemilih sudah berakhir.');

  var rec = getPemilih(nis, ses.peran || 'siswa');
  if (!rec || rec.status !== 'voting' || rec.token !== token) {
    return failure('TOKEN_INVALID', 'Sesi pemilih sudah berakhir.');
  }
  return success({ nis: nis, nama: rec.nama, kelas: rec.kelas, peran: rec.peran });
}

function submitVote(b) {
  var nis = str(b.nis);
  var token = str(b.token);
  var calonId = str(b.calonId);
  var peran = str(b.peran) === 'guru' ? 'guru' : 'siswa';
  if (!nis || !token || !calonId) return failure('VALIDASI', 'Data suara tidak lengkap.');

  ensureDataCache();
  var raw = CACHE.get('sess:' + token);
  if (!raw) return failure('TOKEN_INVALID', 'Sesi berakhir. Silakan masuk lagi.');
  var ses = JSON.parse(raw);
  if (ses.nis !== nis || ses.exp <= Date.now()) {
    return failure('TOKEN_INVALID', 'Sesi berakhir. Silakan masuk lagi.');
  }

  var rec = getPemilih(nis, peran);
  if (!rec || rec.status !== 'voting' || rec.token !== token) {
    return failure('TOKEN_INVALID', 'Sesi tidak valid. Silakan masuk lagi.');
  }

  var calon = null;
  getCachedCalon().forEach(function (c) { if (c.id === calonId) calon = c; });
  if (!calon) return failure('CALON_INVALID', 'Calon tidak ditemukan.');

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(6000)) return failure('SIBUK', 'Sistem sedang ramai memproses suara.');
  try {
    var suaraSheet = getSheet('Suara', HEADERS.Suara);
    var finder = suaraSheet.getRange('B:B').createTextFinder(nis).matchEntireCell(true);
    if (finder.findNext()) {
      updatePemilih(rec, 'sudah_vote', '');
      CACHE.remove('sess:' + token);
      removeFromSessionIndex(token);
      return failure('SUDAH_VOTE', 'Hak suara untuk akun ini sudah tercatat sebelumnya.');
    }

    suaraSheet.appendRow([new Date(), nis, calonId, peran]);

    var counter = getRekapCounter();
    counter[calonId] = Number(counter[calonId] || 0) + 1;
    cachePutJson('rekap', counter, TTL.data);
    CACHE.put('rekap_at', timestampSheet(), TTL.data);

    updatePemilih(rec, 'sudah_vote', '');
    CACHE.remove('sess:' + token);
    removeFromSessionIndex(token);
    addLog(nis, 'vote', 'calon=' + calonId + ', peran=' + peran);

    return success({
      calonId: calonId,
      noUrut: calon.noUrut,
      nama: calon.namaCalon + ' & ' + calon.namaWakil
    });
  } finally {
    lock.releaseLock();
  }
}

function getCalon() {
  return success(getCachedCalon());
}

// ============================================================
// ENDPOINT ADMIN & REKAP PANITIA
// ============================================================

function loginAdmin(b) {
  var user = str(b.user);
  var pass = String(b.pass || '');
  if (!user || !pass) return failure('VALIDASI', 'Username dan password wajib diisi.');

  var found = null;
  readRows('Admin').forEach(function (r) {
    if (str(r.Username) === user) found = r;
  });
  if (!found || str(found.PasswordHash).toLowerCase() !== hashPassword(pass)) {
    return failure('ADMIN_INVALID', 'Username atau password salah.');
  }

  var sid = Utilities.getUuid();
  var exp = Date.now() + TTL.admin * 1000;
  CACHE.put('admin:' + sid, user, TTL.admin);
  addLog('-', 'login_admin', 'user=' + user);
  return success({ sid: sid, username: user, expiresAt: exp });
}

function getRekap(b) {
  if (!isAdmin(b.adminSid)) return failure('ADMIN_INVALID', 'Sesi admin habis. Silakan masuk lagi.');
  ensureDataCache();
  var counter = getRekapCounter();
  var items = getCachedCalon().map(function (c) {
    return {
      calonId: c.id,
      noUrut: c.noUrut,
      nama: c.namaCalon + ' & ' + c.namaWakil,
      suara: Number(counter[c.id] || 0)
    };
  });

  var suaraRows = readRows('Suara');
  var suaraSiswa = 0;
  var suaraGuru = 0;
  suaraRows.forEach(function (r) {
    if (str(r.Peran) === 'guru') suaraGuru++;
    else suaraSiswa++;
  });

  var totalSuara = items.reduce(function (sum, it) { return sum + it.suara; }, 0);
  var totalDpt = Number(CACHE.get('dpt') || 0);

  return success({
    items: items,
    totalDpt: totalDpt,
    totalSuara: totalSuara,
    persentase: totalDpt ? Math.round((totalSuara / totalDpt) * 1000) / 10 : 0,
    totalSiswa: Number(CACHE.get('dpt_siswa') || 0),
    suaraSiswa: suaraSiswa,
    totalGuru: Number(CACHE.get('dpt_guru') || 0),
    suaraGuru: suaraGuru,
    updatedAt: CACHE.get('rekap_at') || nowIso()
  });
}

function getDaftarBelumVote(b) {
  if (!isAdmin(b.adminSid)) return failure('ADMIN_INVALID', 'Sesi admin habis. Silakan masuk lagi.');
  ensureDataCache();
  var list = readChunks('siswa_list') || [];
  return success(list
    .filter(function (s) { return s.status !== 'sudah_vote'; })
    .map(function (s) {
      return { nis: s.nis, nama: s.nama, kelas: s.kelas, peran: s.peran || 'siswa', status: s.status };
    }));
}

function getLog(b) {
  if (!isAdmin(b.adminSid)) return failure('ADMIN_INVALID', 'Sesi admin habis. Silakan masuk lagi.');
  var sh = getSheet('Log', HEADERS.Log);
  var lastRow = sh.getLastRow();
  var dariSheet = [];
  if (lastRow >= 2) {
    var start = Math.max(2, lastRow - 99);
    var values = sh.getRange(start, 1, lastRow - start + 1, 4).getValues();
    dariSheet = values.map(function (r) {
      return {
        timestamp: r[0] instanceof Date ? r[0].toISOString() : str(r[0]),
        nis: str(r[1]), aksi: str(r[2]), detail: str(r[3])
      };
    });
  }
  var dariCache = cacheGetJson('log_buffer') || [];
  var semua = dariCache.concat(dariSheet).sort(function (a, b2) {
    return String(b2.timestamp).localeCompare(String(a.timestamp));
  });
  return success(semua.slice(0, 50));
}

function resetStatusVote(b) {
  if (!isAdmin(b.adminSid)) return failure('ADMIN_INVALID', 'Sesi admin habis. Silakan masuk lagi.');
  var nis = str(b.nis);
  var peran = str(b.peran) === 'guru' ? 'guru' : 'siswa';
  var admin = str(b.admin) || 'admin';
  if (!nis) return failure('VALIDASI', 'Identitas wajib diisi.');

  ensureDataCache();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return failure('SIBUK', 'Sistem sedang sibuk.');
  try {
    var rec = getPemilih(nis, peran);
    if (!rec) return failure('NIS_TIDAK_ADA', 'Data pemilih tidak ditemukan.');

    var sh = getSheet('Suara', HEADERS.Suara);
    var finder = sh.getRange('B:B').createTextFinder(nis).matchEntireCell(true);
    var matches = finder.findAll();
    var counter = getRekapCounter();
    var removed = 0;
    for (var i = matches.length - 1; i >= 0 && removed < 10; i--) {
      var row = matches[i].getRow();
      var calonId = str(sh.getRange(row, 3).getValue());
      sh.deleteRow(row);
      if (calonId) counter[calonId] = Math.max(0, Number(counter[calonId] || 0) - 1);
      removed++;
    }
    cachePutJson('rekap', counter, TTL.data);

    if (rec.token) {
      CACHE.remove('sess:' + rec.token);
      removeFromSessionIndex(rec.token);
    }
    updatePemilih(rec, 'belum', '');
    addLog(nis, 'admin_reset', 'oleh=' + admin + ', suara_dihapus=' + removed);

    return success({ nis: nis, status: 'belum', suaraDihapus: removed });
  } finally {
    lock.releaseLock();
  }
}

function refreshCache(b) {
  if (!isAdmin(b.adminSid)) return failure('ADMIN_INVALID', 'Sesi admin habis. Silakan masuk lagi.');
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    rebuildDataCache();
    return success({ at: nowIso() });
  } finally {
    lock.releaseLock();
  }
}

// ============================================================
// TRIGGER 10 MENIT (LOG, REKAP, AUTO-EXPIRE SESI)
// ============================================================

function flushLog(alreadyLocked) {
  var buf = cacheGetJson('log_buffer') || [];
  if (!buf.length) return 0;

  function write() {
    var sh = getSheet('Log', HEADERS.Log);
    var rows = buf.map(function (e) {
      return [new Date(e.timestamp), e.nis, e.aksi, e.detail];
    });
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, 4).setValues(rows);
    CACHE.remove('log_buffer');
    return rows.length;
  }

  if (alreadyLocked) return write();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) return 0;
  try {
    return write();
  } catch (e) {
    return 0;
  } finally {
    lock.releaseLock();
  }
}

function syncRekap(alreadyLocked) {
  function write() {
    var counter = getRekapCounter();
    var calon = getCachedCalon();
    var waktu = timestampSheet();
    var rows = calon.map(function (c) {
      return [c.id, c.namaCalon + ' & ' + c.namaWakil, Number(counter[c.id] || 0), waktu];
    });
    var sh = getSheet('Rekap', HEADERS.Rekap);
    sh.getRange(1, 1, 1, 4).setValues([HEADERS.Rekap]);
    var last = Math.max(2, sh.getLastRow());
    sh.getRange(2, 1, Math.max(1, last - 1), 4).clearContent();
    if (rows.length) sh.getRange(2, 1, rows.length, 4).setValues(rows);
    cachePutJson('rekap', counter, TTL.data);
    CACHE.put('rekap_at', waktu, TTL.data);
  }

  if (alreadyLocked) return write();
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    return write();
  } finally {
    lock.releaseLock();
  }
}

/** Kedaluwarsakan sesi >15m untuk Siswa & Guru, flush log, dan sinkronkan rekap ke Sheet. */
function autoExpireSessions() {
  ensureDataCache();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return;
  try {
    var now = Date.now();
    var idx = getSessionIndex();
    var sisa = [];
    idx.forEach(function (s) {
      var raw = CACHE.get('sess:' + s.token);
      var ses = null;
      try { ses = raw ? JSON.parse(raw) : null; } catch (e) { ses = null; }
      if (!ses || ses.exp <= now) {
        CACHE.remove('sess:' + s.token);
        var nis = ses ? ses.nis : s.nis;
        var peran = (ses && ses.peran) || s.peran || 'siswa';
        var rec = getPemilih(nis, peran);
        if (rec && rec.status === 'voting' && rec.token === s.token) {
          updatePemilih(rec, 'belum', '');
          addLog(nis, 'session_expired', 'trigger_10m');
        }
      } else {
        sisa.push(s);
      }
    });
    saveSessionIndex(sisa);

    var list = readChunks('siswa_list') || [];
    list.forEach(function (s) {
      if (s.status !== 'voting' || !s.token) return;
      if (!CACHE.get('sess:' + s.token)) {
        var rec = getPemilih(s.nis, s.peran || 'siswa');
        if (rec && rec.status === 'voting' && rec.token === s.token) {
          updatePemilih(rec, 'belum', '');
          addLog(s.nis, 'session_expired', 'token_hilang');
        }
      }
    });

    flushLog(true);
    syncRekap(true);
  } finally {
    lock.releaseLock();
  }
}

// ============================================================
// ENTRY POINT
// ============================================================

function doGet(e) {
  try {
    var action = e && e.parameter ? e.parameter.action : '';
    if (action === 'getCalon') return jsonEnvelope(getCalon());
    return jsonEnvelope(success({
      service: 'pemilu-osis-smkbogor',
      status: 'ready',
      time: nowIso(),
      spreadsheetId: SS.getId()
    }));
  } catch (err) {
    return jsonEnvelope(failure('SERVER', String(err && err.message ? err.message : err)));
  }
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonEnvelope(failure('VALIDASI', 'Body permintaan kosong.'));
    }
    var b = JSON.parse(e.postData.contents);
    var action = str(b.action);
    var result;

    switch (action) {
      case 'loginPemilih':      result = loginPemilih(b); break;
      case 'getCalon':          result = getCalon(); break;
      case 'submitVote':        result = submitVote(b); break;
      case 'loginAdmin':        result = loginAdmin(b); break;
      case 'getRekap':          result = getRekap(b); break;
      case 'getDaftarBelumVote': result = getDaftarBelumVote(b); break;
      case 'getLog':            result = getLog(b); break;
      case 'resetStatusVote':   result = resetStatusVote(b); break;
      case 'refreshCache':      result = refreshCache(b); break;
      case 'cekSesi':           result = cekSesi(b); break;
      case 'health':            result = success({ time: nowIso(), ready: true }); break;
      default:                  result = failure('VALIDASI', 'Action tidak dikenal: ' + action);
    }
    return jsonEnvelope(result);
  } catch (err) {
    return jsonEnvelope(failure('SERVER', String(err && err.message ? err.message : err)));
  }
}

/** Jalankan dari editor Apps Script untuk mengganti password admin. */
function gantiPasswordAdmin(username, passwordBaru) {
  var sh = getSheet('Admin', HEADERS.Admin);
  var rows = sh.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (str(rows[i][0]) === str(username)) {
      sh.getRange(i + 1, 2).setValue(hashPassword(passwordBaru));
      return 'Password admin ' + username + ' diperbarui.';
    }
  }
  return 'Username tidak ditemukan.';
}

function initSheets() {
  Object.keys(HEADERS).forEach(function (name) { getSheet(name, HEADERS[name]); });
  var admin = getSheet('Admin', HEADERS.Admin);
  if (admin.getLastRow() < 2) {
    admin.appendRow(['admin', hashPassword('admin123')]);
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    rebuildDataCache();
  } finally {
    lock.releaseLock();
  }
  return 'Spreadsheet siap dipakai untuk Siswa & Guru.';
}
