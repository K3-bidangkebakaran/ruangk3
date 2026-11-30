/**
 * CADANGAN OTOMATIS RUANGK3 -> GOOGLE DRIVE (versi 2, 2026-12)
 *
 * Menyalin data ruangk3.com (absensi & hasil APK PIC, peserta, hasil ujian, materi, berita, gambar, dll.) ke folder
 * Google Drive setiap hari. Ini CADANGAN: website tetap membaca dari Firebase. Folder Drive tidak dipakai website.
 *
 * Hasil di Drive (di dalam folder cadangan):
 *   Backup-2026-12-01/            <- satu folder per hari
 *     _ringkasan.txt              <- daftar node yang OK / GAGAL / belum selesai
 *     kegiatan.json, ...          <- node kecil: satu file per node
 *     dh_hasil/bagian-0001.json   <- node besar: per bagian (±300 anak per berkas)
 *   media/                        <- semua PDF & gambar besar, satu file per isi (tidak diunggah ulang bila sama)
 * Di dalam file .json, PDF/gambar besar diganti rujukan "@media/nama-file.ext".
 *
 * Perbaikan versi 2 (dulu dh_kegiatan, dh_hasil, peserta, dll. SELALU terlewat karena kehabisan waktu, dan
 * dh_media / riwayat_ujian gagal karena lebih dari 50 MB):
 *   - Urutan PRIORITAS: data absensi & ujian lebih dulu, gambar berat terakhir.
 *   - Node besar diambil PER BAGIAN (±300 anak per permintaan; mengecil sendiri bila terlalu besar; satu anak > batas dipecah per cucu).
 *   - Kehabisan waktu -> dilanjutkan otomatis 1 menit kemudian (pemicu sekali jalan), sampai semua selesai.
 *     Yang sudah tersimpan hari itu tidak diulang.
 *   - Daftar media yang sudah ada dibaca sekali per putaran (dulu dicek satu per satu, lambat).
 *   - ID folder: diisi di CONFIG, ATAU disimpan otomatis (Script Property), ATAU dicari dari folder "Backup-..." yang ada.
 *
 * CARA PASANG / PERBARUI:
 *   1. Buka proyek Apps Script cadangan -> ganti SELURUH isi dengan kode ini -> Simpan.
 *      (FOLDER_ID boleh dibiarkan TEMPEL_ID_FOLDER_DI_SINI bila skrip lama sudah pernah berjalan: folder ditemukan otomatis.)
 *   2. Pilih fungsi "setup" -> Jalankan (sekali). Cadangan langsung berjalan lalu tiap hari ±02.00.
 */

var CONFIG = {
  FOLDER_ID: 'TEMPEL_ID_FOLDER_DI_SINI', // boleh diisi ID folder cadangan; JANGAN di-commit ke GitHub
  DB_URL: 'https://portal-k3-bidang-kebakaran-default-rtdb.asia-southeast1.firebasedatabase.app',
  API_KEY: 'AIzaSyA2ow2lR4Z3lX7zBcZC5Xg3eWlDm7KNAAg',
  ROOT: 'artifacts/k3-kebakaran-app-v5/public/data',
  KEEP_BACKUPS: 14,                 // simpan 14 folder harian terakhir, yang lebih lama dibuang ke Sampah Drive
  MIN_MEDIA_CHARS: 20000,           // string data:... lebih panjang dari ini disimpan sebagai file terpisah
  // node penting lebih dulu (urutan ini), sisanya menyusul, node gambar berat (BERAT) paling akhir
  PRIORITAS: ['dh_kegiatan', 'dh_hasil', 'dh_upd', 'dh_sampah', 'dh_adm', 'dh_pic', 'kegiatan', 'peserta', 'riwayat_ujian', 'verifikasi_ujian',
    'dh_nilai_in', 'dh_nilai_st', 'dh_ttdp_st', 'dh_nara_st', 'dh_selfie_st', 'praktik_nilai', 'tim', 'akun_bidang', 'pengeluaran', 'pengaturan_tabungan',
    'penyelenggara_pjk3', 'kategori_k3', 'soal', 'riksa_laporan', 'riksa_petugas', 'berita', 'modul'],
  BERAT: ['dh_media', 'dh_wmedia', 'dh_ttdp_ttd', 'dh_nara_ttd', 'dh_selfie_foto', 'dh_info_foto', 'berita_foto', 'modul_dokumen', 'pjk3_mitra', 'riksa_foto', 'riksa_laporan_data'],
  // node yang diambil per anak (satu berkas per anak di subfolder): yang besar / pernah gagal > 50 MB
  PER_ANAK: ['dh_hasil', 'dh_media', 'dh_wmedia', 'dh_ttdp_ttd', 'dh_nara_ttd', 'dh_selfie_foto', 'dh_info_foto', 'riwayat_ujian', 'peserta',
    'modul', 'modul_dokumen', 'berita', 'berita_foto', 'pjk3_mitra', 'riksa_foto', 'riksa_laporan_data', 'soal'],
  SKIP: ['live_cbt', 'visitor'],    // tidak perlu dicadangkan (sementara / besar tanpa arti)
  BATAS_WAKTU_MS: 4.5 * 60 * 1000,  // batas aman per putaran (Apps Script maksimal 6 menit)
  BATAS_LANJUT: 12                  // maksimal putaran lanjutan per hari
};

function setup() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    var h = t.getHandlerFunction();
    if (h === 'backupSekarang' || h === 'backupLanjut') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('backupSekarang').timeBased().everyDays(1).atHour(2).create();
  backupSekarang();
}

function backupSekarang() { jalan_(false); }
function backupLanjut() { jalan_(true); }

function jalan_(lanjutan) {
  var mulai = Date.now(), props = PropertiesService.getScriptProperties();
  hapusPemicuLanjut_();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return;
  try {
    var token = getIdToken_();
    var root = folderCadangan_();
    var mediaFolder = getOrCreateFolder_(root, 'media');
    var tanggal = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd');
    if (lanjutan && props.getProperty('BK_TANGGAL')) tanggal = props.getProperty('BK_TANGGAL'); // lanjutan dini hari tetap ke folder hari mulai
    if (!lanjutan) { props.setProperty('BK_TANGGAL', tanggal); props.setProperty('BK_PUTARAN', '0'); bersihPosisi_(); }
    var putaran = +(props.getProperty('BK_PUTARAN') || 0) + 1; props.setProperty('BK_PUTARAN', String(putaran));
    var hariIni = getOrCreateFolder_(root, 'Backup-' + tanggal);
    var ada = namaBerkas_(hariIni), mediaAda = namaBerkas_(mediaFolder);
    var log = [], mediaBaru = { n: 0, ada: 0 }, habis = false;
    var simpanMedia = function (nama, mime, b64) {
      if (mediaAda[nama]) { mediaBaru.ada++; return; }
      mediaFolder.createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime, nama)); mediaAda[nama] = 1; mediaBaru.n++;
    };

    var semua = Object.keys(fbGet_(CONFIG.ROOT, token, true) || {}).filter(function (k) { return CONFIG.SKIP.indexOf(k) < 0; });
    var urut = CONFIG.PRIORITAS.filter(function (k) { return semua.indexOf(k) >= 0; })
      .concat(semua.filter(function (k) { return CONFIG.PRIORITAS.indexOf(k) < 0 && CONFIG.BERAT.indexOf(k) < 0; }).sort())
      .concat(CONFIG.BERAT.filter(function (k) { return semua.indexOf(k) >= 0; }));

    for (var i = 0; i < urut.length && !habis; i++) {
      var key = urut[i];
      if (ada[key + '.json'] || ada[key + ' (selesai)']) continue; // sudah tersimpan hari ini
      if (Date.now() - mulai > CONFIG.BATAS_WAKTU_MS) { habis = true; break; }
      try {
        if (CONFIG.PER_ANAK.indexOf(key) >= 0) {
          var r = simpanPerAnak_(hariIni, key, CONFIG.ROOT + '/' + key, token, simpanMedia, mulai);
          if (r.selesai) { tulisTeks_(hariIni, key + ' (selesai)', r.n + ' item'); log.push('OK: ' + key + ' (' + r.n + ' item)'); }
          else { habis = true; log.push('BELUM SELESAI: ' + key + ' (' + r.n + ' item tersimpan, dilanjutkan)'); }
          if (r.gagal.length) log.push('  gagal sebagian ' + key + ': ' + r.gagal.slice(0, 5).join('; '));
        } else {
          var data;
          try { data = fbGet_(CONFIG.ROOT + '/' + key, token, false); }
          catch (e) { // terlalu besar: otomatis per anak
            var r2 = simpanPerAnak_(hariIni, key, CONFIG.ROOT + '/' + key, token, simpanMedia, mulai);
            if (r2.selesai) { tulisTeks_(hariIni, key + ' (selesai)', r2.n + ' item'); log.push('OK (per anak): ' + key); } else { habis = true; log.push('BELUM SELESAI: ' + key); }
            continue;
          }
          tulisJson_(hariIni, key + '.json', ekstrakMedia_(data, key, simpanMedia));
          log.push('OK: ' + key);
        }
      } catch (e) {
        log.push('GAGAL: ' + key + ' -> ' + e.message);
      }
    }

    var catatan = props.getProperty('BK_LOG') || '';
    catatan = (lanjutan ? catatan : '') + '--- Putaran ' + putaran + ' (' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'HH:mm') + ') ---\n' + log.join('\n') +
      '\nMedia baru: ' + mediaBaru.n + ', sudah ada: ' + mediaBaru.ada + '\nDurasi: ' + Math.round((Date.now() - mulai) / 1000) + ' detik\n';
    ada = namaBerkas_(hariIni);
    var belum = urut.filter(function (k) { return !(ada[k + '.json'] || ada[k + ' (selesai)']); });
    if (belum.length && putaran < CONFIG.BATAS_LANJUT) {
      catatan += 'Belum selesai (' + belum.length + '): ' + belum.join(', ') + ' -> dilanjutkan 1 menit lagi\n';
      ScriptApp.newTrigger('backupLanjut').timeBased().after(60 * 1000).create();
    } else if (belum.length) catatan += 'BERHENTI (batas putaran). Belum tersimpan: ' + belum.join(', ') + '\n';
    else catatan += 'SEMUA SELESAI.\n';
    props.setProperty('BK_LOG', catatan.slice(-8500));
    tulisTeks_(hariIni, '_ringkasan.txt', catatan);
    if (!belum.length) buangBackupLama_(root);
    Logger.log(catatan);
  } finally { lock.releaseLock(); }
}

/** Simpan satu node besar PER BAGIAN: banyak anak sekaligus per permintaan (orderBy="$key" + limitToFirst + startAt),
 *  satu berkas per bagian (<node>/bagian-0001.json ...). Ukuran bagian mengecil sendiri bila terlalu besar; satu anak yang
 *  terlalu besar dipecah per cucu (<node>/<anak>/<cucu>.json). Posisi terakhir disimpan (Script Property BKP:/BKC:/BKN:)
 *  sehingga putaran lanjutan meneruskan, bukan mengulang. */
function simpanPerAnak_(hariIni, key, path, token, simpanMedia, mulai) {
  var props = PropertiesService.getScriptProperties(), dir = getOrCreateFolder_(hariIni, key), res = { n: 0, selesai: true, gagal: [] };
  var pos = props.getProperty('BKP:' + key), bag = +(props.getProperty('BKC:' + key) || 0), n = +(props.getProperty('BKN:' + key) || 0);
  var ukuran = +(props.getProperty('BKS:' + key) || 300);
  while (true) {
    if (Date.now() - mulai > CONFIG.BATAS_WAKTU_MS) { res.n = n; res.selesai = false; return res; }
    var q = 'orderBy=' + encodeURIComponent('"$key"') + '&limitToFirst=' + (ukuran + (pos ? 1 : 0)) + (pos ? '&startAt=' + encodeURIComponent(JSON.stringify(pos)) : '');
    var data;
    try { data = fbGetQ_(path, token, q); }
    catch (e) {
      if (ukuran > 1) { ukuran = Math.max(1, Math.floor(ukuran / 4)); props.setProperty('BKS:' + key, String(ukuran)); continue; }
      // satu anak pun terlalu besar: ambil kuncinya saja lalu simpan per cucu
      var k1 = urutKunci_(Object.keys(fbGetQ_(path, token, 'shallow=true&orderBy=' + encodeURIComponent('"$key"') + '&limitToFirst=2' + (pos ? '&startAt=' + encodeURIComponent(JSON.stringify(pos)) : '')) || {})).filter(function (k) { return k !== pos; })[0];
      if (k1 === undefined) break;
      simpanPerCucu_(dir, key, path + '/' + encodeURIComponent(k1), k1, token, simpanMedia, mulai, res);
      pos = k1; n++; props.setProperty('BKP:' + key, pos); props.setProperty('BKN:' + key, String(n)); ukuran = 300; props.setProperty('BKS:' + key, '300');
      continue;
    }
    var keys = urutKunci_(Object.keys(data || {})).filter(function (k) { return k !== pos; });
    if (!keys.length) break;
    var isi = {}; keys.forEach(function (k) { isi[k] = data[k]; });
    bag++; tulisJson_(dir, 'bagian-' + ('000' + bag).slice(-4) + '.json', ekstrakMedia_(isi, key, simpanMedia));
    n += keys.length; pos = keys[keys.length - 1];
    props.setProperty('BKP:' + key, pos); props.setProperty('BKC:' + key, String(bag)); props.setProperty('BKN:' + key, String(n));
    if (keys.length < ukuran) break; // bagian terakhir
    if (ukuran < 300) { ukuran = Math.min(300, ukuran * 2); props.setProperty('BKS:' + key, String(ukuran)); }
  }
  res.n = n; return res;
}
function simpanPerCucu_(dir, key, path, a, token, simpanMedia, mulai, res) {
  var sub = getOrCreateFolder_(dir, aman_(a)), adaSub = namaBerkas_(sub), cucu = Object.keys(fbGet_(path, token, true) || {});
  for (var c = 0; c < cucu.length; c++) {
    var nc = aman_(cucu[c]) + '.json'; if (adaSub[nc]) continue;
    try { tulisJson_(sub, nc, ekstrakMedia_(fbGet_(path + '/' + encodeURIComponent(cucu[c]), token, false), key + '-' + a + '-' + cucu[c], simpanMedia)); }
    catch (e3) { res.gagal.push(a + '/' + cucu[c] + ': ' + e3.message); }
  }
}
/** Urutan kunci seperti Firebase: kunci bilangan bulat (32-bit) dulu secara angka, lalu teks secara leksikografis. */
function urutKunci_(ks) {
  var angka = function (k) { return /^-?\d{1,10}$/.test(k) && +k >= -2147483648 && +k <= 2147483647; };
  return ks.slice().sort(function (a, b) { var x = angka(a), y = angka(b); if (x && y) return (+a) - (+b); if (x) return -1; if (y) return 1; return a < b ? -1 : a > b ? 1 : 0; });
}
function bersihPosisi_() { var p = PropertiesService.getScriptProperties(), all = p.getProperties(); Object.keys(all).forEach(function (k) { if (/^BK[PCNS]:/.test(k)) p.deleteProperty(k); }); }

function aman_(s) { return String(s).replace(/[\\/:*?"<>|#%]+/g, '-').slice(0, 120); }
function namaBerkas_(folder) { var o = {}, it = folder.getFiles(); while (it.hasNext()) o[it.next().getName()] = 1; return o; }
function hapusPemicuLanjut_() { ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'backupLanjut') ScriptApp.deleteTrigger(t); }); }

/** Folder cadangan: CONFIG.FOLDER_ID -> Script Property FOLDER_ID -> induk folder "Backup-YYYY-MM-DD" terbaru di Drive. Hasilnya disimpan. */
function folderCadangan_() {
  var props = PropertiesService.getScriptProperties(), id = CONFIG.FOLDER_ID;
  if (id && id.indexOf('TEMPEL') < 0) { props.setProperty('FOLDER_ID', id); return DriveApp.getFolderById(id); }
  id = props.getProperty('FOLDER_ID');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) { } }
  var it = DriveApp.searchFolders("title contains 'Backup-20' and trashed = false"), terbaru = null;
  while (it.hasNext()) { var b = it.next(); if (/^Backup-\d{4}-\d{2}-\d{2}$/.test(b.getName()) && (!terbaru || b.getName() > terbaru.getName())) terbaru = b; }
  if (terbaru) { var p = terbaru.getParents(); if (p.hasNext()) { var root = p.next(); props.setProperty('FOLDER_ID', root.getId()); return root; } }
  throw new Error('Folder cadangan tidak ditemukan. Isi CONFIG.FOLDER_ID dengan ID folder cadangan, lalu jalankan setup sekali.');
}

/* ---------- Firebase ---------- */

function getIdToken_() {
  var props = PropertiesService.getScriptProperties();
  var refresh = props.getProperty('FB_REFRESH_TOKEN');
  var headers = { Referer: 'https://ruangk3.com/' };
  if (refresh) {
    var r = UrlFetchApp.fetch('https://securetoken.googleapis.com/v1/token?key=' + CONFIG.API_KEY, {
      method: 'post', contentType: 'application/x-www-form-urlencoded', headers: headers, muteHttpExceptions: true,
      payload: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(refresh)
    });
    if (r.getResponseCode() === 200) {
      var j = JSON.parse(r.getContentText());
      props.setProperty('FB_REFRESH_TOKEN', j.refresh_token);
      return j.id_token;
    }
  }
  var s = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + CONFIG.API_KEY, {
    method: 'post', contentType: 'application/json', headers: headers, muteHttpExceptions: true,
    payload: JSON.stringify({ returnSecureToken: true })
  });
  if (s.getResponseCode() !== 200) {
    throw new Error('Gagal masuk ke Firebase (login anonim): ' + s.getContentText());
  }
  var sj = JSON.parse(s.getContentText());
  props.setProperty('FB_REFRESH_TOKEN', sj.refreshToken);
  return sj.idToken;
}

function fbGet_(path, token, shallow) {
  var url = CONFIG.DB_URL + '/' + path + '.json?auth=' + encodeURIComponent(token) + (shallow ? '&shallow=true' : '');
  var r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, headers: { Referer: 'https://ruangk3.com/' } });
  if (r.getResponseCode() !== 200) throw new Error('HTTP ' + r.getResponseCode() + ' pada ' + path);
  var t = r.getContentText();
  if (t.length > 45 * 1024 * 1024) throw new Error('terlalu besar (' + Math.round(t.length / 1048576) + ' MB)');
  return JSON.parse(t);
}

function fbGetQ_(path, token, query) {
  var url = CONFIG.DB_URL + '/' + path + '.json?auth=' + encodeURIComponent(token) + '&' + query;
  var r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, headers: { Referer: 'https://ruangk3.com/' } });
  if (r.getResponseCode() !== 200) throw new Error('HTTP ' + r.getResponseCode() + ' pada ' + path);
  var t = r.getContentText();
  if (t.length > 45 * 1024 * 1024) throw new Error('terlalu besar');
  return JSON.parse(t);
}

/* ---------- Media: pisahkan PDF/gambar besar dari JSON ---------- */

// Mengganti setiap string "data:<mime>;base64,..." yang panjang dengan rujukan "@media/<file>"
// dan memanggil simpan(nama, mime, base64) untuk file aslinya. Mengembalikan salinan data yang sudah bersih.
function ekstrakMedia_(nilai, jalur, simpan) {
  if (typeof nilai === 'string') {
    if (nilai.length >= CONFIG.MIN_MEDIA_CHARS && nilai.indexOf('data:') === 0) {
      var koma = nilai.indexOf(',');
      var m = koma > 0 && koma < 200 ? /^data:([^;,]+)(;[^,]*)?$/.exec(nilai.slice(0, koma)) : null;
      if (m && /;base64/.test(m[2] || '')) {
        var mime = m[1];
        var b64 = nilai.slice(koma + 1);
        var nama = 'file_' + md5_(b64) + '.' + ekstensi_(mime); // nama dari isi file -> salinan identik tidak dobel
        simpan(nama, mime, b64);
        return '@media/' + nama;
      }
    }
    return nilai;
  }
  if (Array.isArray(nilai)) {
    return nilai.map(function (v, i) { return ekstrakMedia_(v, jalur + '-' + i, simpan); });
  }
  if (nilai && typeof nilai === 'object') {
    var out = {};
    Object.keys(nilai).forEach(function (k) { out[k] = ekstrakMedia_(nilai[k], jalur + '-' + k, simpan); });
    return out;
  }
  return nilai;
}

function md5_(teks) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, teks);
  return bytes.map(function (b) { var v = (b < 0 ? b + 256 : b).toString(16); return v.length === 1 ? '0' + v : v; }).join('').slice(0, 12);
}
function ekstensi_(mime) {
  var peta = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'video/mp4': 'mp4' };
  return peta[mime] || (mime.split('/')[1] || 'bin').replace(/[^a-z0-9]/gi, '');
}

/* ---------- Drive ---------- */

function getOrCreateFolder_(parent, nama) {
  var it = parent.getFoldersByName(nama);
  return it.hasNext() ? it.next() : parent.createFolder(nama);
}
function tulisJson_(folder, nama, objek) { tulisTeks_(folder, nama, JSON.stringify(objek)); }
function tulisTeks_(folder, nama, teks) {
  var it = folder.getFilesByName(nama);
  if (it.hasNext()) { it.next().setContent(teks); } else { folder.createFile(nama, teks, MimeType.PLAIN_TEXT); }
}
function buangBackupLama_(root) {
  var daftar = [];
  var it = root.getFolders();
  while (it.hasNext()) { var f = it.next(); if (/^Backup-\d{4}-\d{2}-\d{2}$/.test(f.getName())) daftar.push(f); }
  daftar.sort(function (a, b) { return a.getName() < b.getName() ? 1 : -1; }); // terbaru dulu
  for (var i = CONFIG.KEEP_BACKUPS; i < daftar.length; i++) daftar[i].setTrashed(true); // ke Sampah (bisa dipulihkan)
}
