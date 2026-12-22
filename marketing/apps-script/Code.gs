/**
 * Apps Script KHUSUS aplikasi Marketing LPMI (berkas peserta ke Google Drive).
 * TERPISAH dari Apps Script Daftar Hadir & Riksa Uji: proyek, URL, dan folder sendiri.
 *
 * Pasang (sekali):
 *  1. script.google.com → Proyek baru → tempel seluruh berkas ini. Buat dengan AKUN GOOGLE YANG SAMA dengan Apps Script Daftar Hadir,
 *     karena berkas disimpan di Google Drive yang sama: folder "Data Marketing" sejajar folder "Daftar Hadir & Dokumentasi - LPMI".
 *  2. Jalankan fungsi `setup` sekali (izinkan akses Drive & layanan luar).
 *  3. Deploy → New deployment → Web app: Execute as "Me", Who has access "Anyone" → salin URL Web App.
 *  4. Di aplikasi marketing (akun Koordinator) → Pengaturan → tempel URL Web App.
 *
 * Keamanan: tidak memakai kode akses bersama. Setiap permintaan diperiksa ke Firebase:
 *  - client (tanpa login) hanya bisa mengunggah ke link `mk_link/<kode>` miliknya dan hanya sebelum H-1 (`tutup`);
 *  - marketing / koordinator mengirim idToken Firebase; akun harus terdaftar & aktif di `mk_akun`,
 *    marketing hanya untuk link miliknya, koordinator untuk semua link.
 */
const API_VER = 3;
const FB_API_KEY = 'AIzaSyA2ow2lR4Z3lX7zBcZC5Xg3eWlDm7KNAAg'; // kunci web Firebase (publik, sama dengan yang ada di aplikasi)
const FB_DB = 'https://portal-k3-bidang-kebakaran-default-rtdb.asia-southeast1.firebasedatabase.app';
const FB_ROOT = 'artifacts/k3-kebakaran-app-v5/public/data';
const FB_HDR = { Referer: 'https://ruangk3.com/' };
const ROOT_NAME = 'Data Marketing'; // folder berkas marketing, sejajar folder Daftar Hadir di Drive yang sama
const DH_NAME = 'Daftar Hadir & Dokumentasi - LPMI', PARENT_NAME = 'Ruangk3.com'; // dicari lewat nama (ID tidak disimpan di repo)
const MAX_BYTES = 6 * 1024 * 1024;
const JENIS = { ktp: 'KTP', foto: 'Pas Foto', ijazah: 'Ijazah', surat: 'SPTJM', sk: 'Surat Keterangan Aktif Bekerja', pakta: 'Pakta Integritas', sehat: 'Surat Keterangan Sehat', cv: 'CV' };
/* format yang diterima per jenis: pas foto JPG/PNG, KTP PDF/JPG/PNG, lainnya PDF (aplikasi mengubah foto menjadi PDF sebelum dikirim) */
const FORMAT = { foto: /^image\/(jpeg|png)$/, ktp: /^(application\/pdf|image\/(jpeg|png))$/, ijazah: /^application\/pdf$/, surat: /^application\/pdf$/, sk: /^application\/pdf$/, pakta: /^application\/pdf$/, sehat: /^application\/pdf$/, cv: /^application\/pdf$/ };
const FORMAT_TXT = { foto: 'JPG/PNG', ktp: 'PDF/JPG/PNG' };

function setup() {
  PropertiesService.getScriptProperties().deleteProperty('ROOT_ID'); // cari ulang letak folder (sejajar Daftar Hadir)
  const root = root_(), ps = root.getParents();
  Logger.log('Folder berkas: ' + root.getName() + ' di dalam "' + (ps.hasNext() ? ps.next().getName() : '-') + '" → ' + root.getUrl());
  Logger.log('Siap. Deploy sebagai Web app lalu tempel URL-nya di aplikasi marketing (akun Koordinator → Pengaturan).');
}

/** Sekali jalan di editor: Kode Akses admin web untuk menu Rekap Kegiatan Marketing (panel admin).
 *  Isi SAMA dengan Kode Akses Daftar Hadir (yang sudah tersimpan di perangkat admin), lalu Run. JANGAN di-commit dengan kode asli. */
function aturKodeAdmin() {
  const KODE = 'TEMPEL_KODE_AKSES_DAFTAR_HADIR';
  // Akun Koordinator marketing yang dipakai Apps Script untuk membaca data (buat di panel admin → Akun Marketing, peran Koordinator).
  const KOOR_USER = 'TEMPEL_USERNAME_KOORDINATOR', KOOR_PW = 'TEMPEL_KATA_SANDI_KOORDINATOR';
  if (/^TEMPEL_/.test(KODE) || KODE.length < 6) throw new Error('Ganti TEMPEL_KODE_AKSES_DAFTAR_HADIR dengan Kode Akses Daftar Hadir dulu');
  const props = PropertiesService.getScriptProperties();
  props.setProperty('KODE_ADMIN', KODE);
  if (!/^TEMPEL_/.test(KOOR_USER) && !/^TEMPEL_/.test(KOOR_PW)) {
    props.setProperty('KOOR_EMAIL', KOOR_USER.indexOf('@') > 0 ? KOOR_USER.trim().toLowerCase() : KOOR_USER.trim().toLowerCase() + '@marketing.ruangk3.com');
    props.setProperty('KOOR_PW', KOOR_PW);
    CacheService.getScriptCache().remove('KOOR_TOKEN');
  }
  fbAdmin_('mk_jadwal'); // uji baca Firebase
  Logger.log('Kode Akses admin tersimpan & Firebase terbaca. Rekap Kegiatan Marketing di panel admin siap.');
}

function doGet() { return out_({ ok: true, ver: API_VER, app: 'marketing-lpmi' }); }

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'Permintaan tidak valid' }); }
  try {
    switch (req.action) {
      case 'ping': return out_({ ok: true, ver: API_VER });
      case 'upload': return out_(withLock_(function () { return upload_(req); }));
      case 'lihat': return out_(lihat_(req));
      case 'template': return out_(withLock_(function () { return template_(req); }));
      case 'folder': return out_(folder_(req));
      case 'rekapAdmin': return out_(rekapAdmin_(req));
      default: return out_({ ok: false, error: 'Aksi tidak dikenal: ' + req.action });
    }
  } catch (err) {
    return out_({ ok: false, error: String((err && err.message) || err) });
  }
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { return fn(); } finally { lock.releaseLock(); }
}
function out_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

/* ---------------- Firebase (REST, login anonim) ---------------- */
function fbToken_(force) {
  const cache = CacheService.getScriptCache(), props = PropertiesService.getScriptProperties();
  if (!force) { const c = cache.get('FB_IDT'); if (c) return c; }
  let r = null;
  const rt = props.getProperty('FB_RT');
  if (rt) {
    const resp = UrlFetchApp.fetch('https://securetoken.googleapis.com/v1/token?key=' + FB_API_KEY, {
      method: 'post', contentType: 'application/x-www-form-urlencoded', headers: FB_HDR, muteHttpExceptions: true,
      payload: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(rt)
    });
    if (resp.getResponseCode() === 200) { const j = JSON.parse(resp.getContentText()); r = { idToken: j.id_token, refreshToken: j.refresh_token, expiresIn: j.expires_in }; }
  }
  if (!r) {
    const resp = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + FB_API_KEY, {
      method: 'post', contentType: 'application/json', headers: FB_HDR, muteHttpExceptions: true, payload: JSON.stringify({ returnSecureToken: true })
    });
    if (resp.getResponseCode() !== 200) throw new Error('Login anonim Firebase gagal (' + resp.getResponseCode() + ')');
    const j = JSON.parse(resp.getContentText()); r = { idToken: j.idToken, refreshToken: j.refreshToken, expiresIn: j.expiresIn };
  }
  props.setProperty('FB_RT', r.refreshToken);
  cache.put('FB_IDT', r.idToken, Math.max(60, Math.min(3000, (+r.expiresIn || 3600) - 300)));
  return r.idToken;
}
function fbGet_(path) {
  for (let i = 0; i < 2; i++) {
    const r = UrlFetchApp.fetch(FB_DB + '/' + FB_ROOT + '/' + path + '.json?auth=' + encodeURIComponent(fbToken_(i > 0)), { muteHttpExceptions: true, headers: FB_HDR });
    const c = r.getResponseCode();
    if (c === 200) return JSON.parse(r.getContentText());
    if (c === 401 && i === 0) continue;
    if (c === 401) throw new Error('Firebase menolak akses (' + path.split('/')[0] + '). Periksa aturan di marketing/README.md');
    throw new Error('Firebase ' + c);
  }
}
/** Baca Firebase sebagai pemilik Apps Script (melewati aturan; hanya untuk admin web yang memberi Kode Akses admin).
 *  Akses OAuth Google pemilik proyek Firebase (scope di appsscript.json); cadangan Script Property FB_SECRET (Database secret lama). */
/** idToken akun Koordinator (Script Property KOOR_EMAIL/KOOR_PW), disimpan di cache 50 menit */
function koorToken_(force) {
  const props = PropertiesService.getScriptProperties(), em = props.getProperty('KOOR_EMAIL'), pw = props.getProperty('KOOR_PW');
  if (!em || !pw) return '';
  const cache = CacheService.getScriptCache(); let t = force ? '' : cache.get('KOOR_TOKEN');
  if (t) return t;
  const r = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + FB_API_KEY, {
    method: 'post', contentType: 'application/json', headers: FB_HDR, muteHttpExceptions: true, payload: JSON.stringify({ email: em, password: pw, returnSecureToken: true })
  });
  if (r.getResponseCode() !== 200) throw new Error('Akun Koordinator untuk Apps Script tidak bisa masuk (username / kata sandi salah). Perbaiki di aturKodeAdmin lalu Run lagi.');
  t = JSON.parse(r.getContentText()).idToken; cache.put('KOOR_TOKEN', t, 3000); return t;
}
function fbAdmin_(path) {
  const url = FB_DB + '/' + FB_ROOT + '/' + path + '.json';
  let r;
  for (let i = 0; i < 2; i++) { // 1) akun Koordinator
    const t = koorToken_(i > 0); if (!t) break;
    r = UrlFetchApp.fetch(url + '?auth=' + encodeURIComponent(t), { muteHttpExceptions: true, headers: FB_HDR });
    if (r.getResponseCode() === 200) return JSON.parse(r.getContentText());
    if (r.getResponseCode() !== 401) break;
  }
  if (r && r.getResponseCode() === 401) throw new Error('Akun Koordinator untuk Apps Script ditolak Firebase. Pastikan akun itu berperan Koordinator dan aktif di Akun Marketing.');
  r = UrlFetchApp.fetch(url + '?access_token=' + encodeURIComponent(ScriptApp.getOAuthToken()), { muteHttpExceptions: true, headers: FB_HDR }); // 2) Google pemilik proyek Firebase
  if (r.getResponseCode() !== 200) {
    const sec = PropertiesService.getScriptProperties().getProperty('FB_SECRET');
    if (sec) r = UrlFetchApp.fetch(url + '?auth=' + encodeURIComponent(sec), { muteHttpExceptions: true, headers: FB_HDR });
  }
  if (r.getResponseCode() === 200) return JSON.parse(r.getContentText());
  throw new Error('Apps Script belum bisa membaca data marketing (' + r.getResponseCode() + '). Isi KOOR_USER & KOOR_PW (akun Koordinator marketing) di aturKodeAdmin lalu Run lagi.');
}
function adminOk_(req) {
  const k = PropertiesService.getScriptProperties().getProperty('KODE_ADMIN');
  if (!k) throw new Error('Kode Akses admin belum diatur di Apps Script marketing (jalankan aturKodeAdmin).');
  if (String(req.kode || '') !== k) throw new Error('Kode Akses admin salah. Samakan dengan Kode Akses Daftar Hadir (jalankan aturKodeAdmin).');
  return true;
}
/** rekapAdmin {kode} -> {jadwal, link}: seluruh jadwal & link (dengan NIK) untuk menu Rekap Kegiatan Marketing di panel admin */
function rekapAdmin_(req) {
  adminOk_(req);
  return { ok: true, jadwal: fbAdmin_('mk_jadwal') || {}, link: fbAdmin_('mk_link') || {}, t: Date.now() };
}
/** uid akun marketing/koordinator dari idToken Firebase (null bila tidak ada / tidak sah). */
function akun_(idToken) {
  if (!idToken) return null;
  const r = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + FB_API_KEY, {
    method: 'post', contentType: 'application/json', headers: FB_HDR, muteHttpExceptions: true, payload: JSON.stringify({ idToken: String(idToken) })
  });
  if (r.getResponseCode() !== 200) return null;
  const u = (JSON.parse(r.getContentText()).users || [])[0];
  if (!u || !u.localId) return null;
  const p = fbGet_('mk_akun/' + u.localId);
  if (!p || p.aktif === false) return null;
  return { uid: u.localId, nama: p.nama || '', koor: p.peran === 'koordinator' };
}
function kodeOk_(k) { return /^[A-Za-z0-9]{8,40}$/.test(String(k || '')); }
function link_(key) {
  if (!kodeOk_(key)) throw new Error('Link tidak valid');
  const l = fbGet_('mk_link/' + key);
  if (!l || !l.jid) throw new Error('Link tidak ditemukan atau sudah diganti. Minta link terbaru ke marketing.');
  return l;
}
/** Boleh menulis ke link ini? client: sebelum tutup; marketing pemilik / koordinator: kapan saja. */
function bolehTulis_(l, req) {
  const a = akun_(req.idToken);
  if (a && (a.koor || a.uid === l.mk)) return a;
  if (Date.now() < (+l.tutup || 0)) return { uid: '', client: true };
  throw new Error('Pengisian lewat link sudah ditutup (H-1). Hubungi marketing Anda.');
}

/* ---------------- Drive ---------------- */
/** Induk folder "Data Marketing" = induk folder Daftar Hadir (ikut bila folder Daftar Hadir dipindah), cadangan folder "Ruangk3.com", lalu My Drive. */
function induk_() {
  const pertama = nama => { const it = DriveApp.getFoldersByName(nama); while (it.hasNext()) { const f = it.next(); if (!f.isTrashed()) return f; } return null; };
  const dh = pertama(DH_NAME);
  if (dh) { const ps = dh.getParents(); if (ps.hasNext()) return ps.next(); }
  return pertama(PARENT_NAME) || DriveApp.getRootFolder();
}
function root_() {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('ROOT_ID');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) { } }
  const p = induk_(), it = p.getFoldersByName(ROOT_NAME), f = it.hasNext() ? it.next() : p.createFolder(ROOT_NAME);
  props.setProperty('ROOT_ID', f.getId());
  return f;
}
function nama_(s) { return String(s || '').replace(/[\\/:*?"<>|#%]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) || '-'; }
function sub_(parent, name) { const it = parent.getFoldersByName(name); return it.hasNext() ? it.next() : parent.createFolder(name); }
function folderPeserta_(l, p) {
  const j = l.jadwal || {};
  const fj = sub_(root_(), nama_((j.mulai || '') + ' ' + (j.nama || 'KEGIATAN')));
  const fp = sub_(fj, nama_(l.pt));
  return sub_(fp, nama_((p.nama || 'PESERTA') + (p.nik ? ' - ' + p.nik : '')));
}
function decode_(req) {
  const m = /^data:([^;]+);base64,(.*)$/.exec(String(req.data || ''));
  if (!m) throw new Error('Berkas tidak valid');
  const mime = m[1], jenis = String(req.jenis || '');
  if (!(FORMAT[jenis] || /^$/).test(mime)) throw new Error(JENIS[jenis] + ' harus ' + (FORMAT_TXT[jenis] || 'PDF'));
  const bytes = Utilities.base64Decode(m[2]);
  if (bytes.length > MAX_BYTES) throw new Error('Berkas terlalu besar (maks. 5 MB)');
  return { mime: mime, bytes: bytes, ext: mime === 'application/pdf' ? 'pdf' : mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg' };
}

/** upload {key, pid, jenis, data(dataUrl), name, idToken?} → {id, name} */
function upload_(req) {
  const l = link_(req.key), a = bolehTulis_(l, req), jenis = String(req.jenis || '');
  if (!JENIS[jenis]) throw new Error('Jenis berkas tidak dikenal');
  const p = (l.peserta || {})[String(req.pid || '')];
  if (!p) throw new Error('Data peserta belum tersimpan. Isi data peserta dulu.');
  const d = decode_(req), dir = folderPeserta_(l, p);
  const lama = ((p.berkas || {})[jenis] || {}).id;
  if (lama) { try { DriveApp.getFileById(lama).setTrashed(true); } catch (e) { } }
  const nm = nama_(JENIS[jenis] + ' - ' + (p.nama || '')) + '.' + d.ext;
  const f = dir.createFile(Utilities.newBlob(d.bytes, d.mime, nm));
  f.setDescription('mk=' + req.key + ';pid=' + req.pid + ';jenis=' + jenis + ';oleh=' + (a.client ? 'client' : a.uid));
  return { ok: true, id: f.getId(), name: nm, sz: d.bytes.length, mime: d.mime };
}

/** lihat {key, id, idToken} → {dataUrl, name}: hanya marketing pemilik link / koordinator. */
function lihat_(req) {
  let l;
  if (req.kode) { adminOk_(req); if (!kodeOk_(req.key)) throw new Error('Link tidak valid'); l = fbAdmin_('mk_link/' + req.key) || {}; } // admin web
  else { l = link_(req.key); const a = akun_(req.idToken); if (!a || !(a.koor || a.uid === l.mk)) throw new Error('Tidak berhak melihat berkas ini'); }
  const id = String(req.id || ''), milik = Object.keys(l.peserta || {}).some(function (k) { const b = (l.peserta[k] || {}).berkas || {}; return Object.keys(b).some(function (j) { return b[j] && b[j].id === id; }); });
  if (!milik) throw new Error('Berkas tidak termasuk link ini');
  const f = DriveApp.getFileById(id), b = f.getBlob();
  return { ok: true, name: f.getName(), dataUrl: 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes()) };
}

/** template {data, name, jenis: pakta|surat, idToken} (koordinator) → {id, url}: format yang diunduh client (siapa pun dengan link bisa melihat). */
function template_(req) {
  const a = akun_(req.idToken);
  if (!a || !a.koor) throw new Error('Hanya koordinator yang bisa mengunggah format');
  const m = /^data:([^;]+);base64,(.*)$/.exec(String(req.data || ''));
  if (!m) throw new Error('Berkas tidak valid');
  const bytes = Utilities.base64Decode(m[2]);
  if (bytes.length > MAX_BYTES) throw new Error('Berkas terlalu besar (maks. 5 MB)');
  const dir = sub_(root_(), '_Format Dokumen');
  const f = dir.createFile(Utilities.newBlob(bytes, m[1], nama_(req.name || ((req.jenis === 'surat' ? 'Surat Pernyataan' : 'Pakta Integritas') + '.pdf'))));
  f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { ok: true, id: f.getId(), name: f.getName(), url: 'https://drive.google.com/uc?export=download&id=' + f.getId() };
}

/** folder {idToken} (koordinator) → url folder berkas di Drive */
function folder_(req) {
  const a = akun_(req.idToken);
  if (!a || !a.koor) throw new Error('Hanya koordinator');
  return { ok: true, url: root_().getUrl() };
}
