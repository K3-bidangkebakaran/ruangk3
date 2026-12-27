// Jembatan Firebase untuk Portal PIC (ruangk3.com/pic/).
// Memakai proyek Firebase yang sama dengan ruangk3.com, dengan nama app terpisah ("portal-pic")
// supaya sesi login PIC tidak tercampur dengan sesi admin/peserta di halaman utama (satu origin).
//
// Data di Realtime Database (di bawah artifacts/k3-kebakaran-app-v5/public/data):
//   dh_pic/{uid}              profil akun PIC {nama, user, hp, aktif, dibuat, pjk3 ('jabar' = PJK3 LPMI Jawa Barat)}          (dikelola admin utama)
//   dh_kegiatan/{kid}         kegiatan dari lembar Input Kegiatan (aplikasi Daftar Hadir) {nama, tgl[], tempat, peserta[{id,nama,instansi,batal}], upd}
//                             -> SEMUA akun PIC membaca semua kegiatan; hanya aplikasi Daftar Hadir (admin) yang menulisnya
//   dh_hasil/{kid}/{uid}      hasil kerja satu akun PIC {batal, hadir, foto, ttdPic, ttdPicNama, picNama, upd, rev, picUid}
//   dh_nara/{kid}/{key}       info baris narasumber untuk halaman tanda tangan (nama, instansi, materi, kegiatan, tgl); dh_nara_ttd = TTD (PNG); dh_nara_st = penanda waktu
//   dh_nilai/{kid}            info halaman nilai narasumber {nama, tgl[], tempat, sem, kelas[], peserta[{id,nama,instansi,kelas}]} (ditulis website); dh_nilai_in/{kid}/{pid~up|pid~sm} = {v, n, t} nilai dari narasumber; dh_nilai_st = penanda waktu
//   dh_media/{kid}/{key}      gambar (dataURL): s_<pid>_<tanggal> = TTD peserta, f_<pid> = foto, pic = TTD PIC
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js';
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut, updatePassword, reauthenticateWithCredential, EmailAuthProvider } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js';
import { getDatabase, ref, get, set, update, remove, onValue, runTransaction, query, orderByChild, startAt } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-database.js';

const firebaseConfig = {
  apiKey: 'AIzaSyA2ow2lR4Z3lX7zBcZC5Xg3eWlDm7KNAAg',
  authDomain: 'portal-k3-bidang-kebakaran.firebaseapp.com',
  databaseURL: 'https://portal-k3-bidang-kebakaran-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'portal-k3-bidang-kebakaran',
  storageBucket: 'portal-k3-bidang-kebakaran.firebasestorage.app',
  messagingSenderId: '497833559757',
  appId: '1:497833559757:web:01c2de15cd5f56dbb18b84',
};
const ROOT = 'artifacts/k3-kebakaran-app-v5/public/data';
const DOMAIN = 'pic.ruangk3.com'; // tanpa @: username "rina" -> rina@pic.ruangk3.com (bukan email sungguhan); dengan @: dipakai apa adanya
const app = initializeApp(firebaseConfig, 'portal-pic');
const auth = getAuth(app);
const db = getDatabase(app);

const MEDIA_SENDING = new Map();
const fail = (code, message) => Object.assign(new Error(message), { code });
function withTimeout(promise, ms, message) {
  let t;
  return Promise.race([promise, new Promise((_, rej) => { t = setTimeout(() => rej(fail('network', message || 'Koneksi terlalu lambat atau terputus.')), ms); })]).finally(() => clearTimeout(t));
}
function authMessage(e) {
  const c = (e && e.code) || '';
  if (/invalid-credential|wrong-password|user-not-found|invalid-email|invalid-login/.test(c)) return fail('invalid', 'Email/username atau kata sandi salah.');
  if (/too-many-requests/.test(c)) return fail('locked', 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.');
  if (/network-request-failed/.test(c)) return fail('network', 'Tidak ada koneksi internet. Masuk pertama kali membutuhkan sinyal.');
  if (/user-disabled/.test(c)) return fail('inactive', 'Akun ini dinonaktifkan. Hubungi admin utama.');
  if (/weak-password/.test(c)) return fail('weak', 'Kata sandi baru terlalu lemah (minimal 6 karakter).');
  if (/requires-recent-login/.test(c)) return fail('session', 'Demi keamanan, masuk ulang dulu lalu ganti kata sandi.');
  return e && e.code ? fail(e.code, e.message) : e;
}
const clean = (o) => JSON.parse(JSON.stringify(o, (k, v) => (v === undefined ? null : v)));
async function profile(uid) { return (await withTimeout(get(ref(db, `${ROOT}/dh_pic/${uid}`)), 20000)).val(); }

let firstState;
const ready = new Promise((res) => { firstState = res; });
onAuthStateChanged(auth, (u) => { firstState(); window.dispatchEvent(new CustomEvent('pic-auth', { detail: u ? { uid: u.uid } : null })); });

/* Mode Pemeliharaan (2026-12-26): pendengar langsung pengaturan_pemeliharaan (node < 1 KB) -> /maint.js (RK3Maint.terapkan), supaya teks berjalan
   jadwal & layar pemeliharaan berlaku seketika dan tetap jalan walau aturan REST publik belum terpasang. Dipasang sekali setelah login. */
let maintOff = null;
onAuthStateChanged(auth, (u) => {
  if (u && !maintOff) { try { maintOff = onValue(ref(db, `${ROOT}/pengaturan_pemeliharaan`), (s) => { try { window.RK3Maint && window.RK3Maint.terapkan(s.val()); } catch (e) { } }, () => { maintOff = null; }); } catch (e) { maintOff = null; } }
  else if (!u && maintOff) { try { maintOff(); } catch (e) { } maintOff = null; }
});

window.PicFB = {
  ready,
  uid: () => (auth.currentUser ? auth.currentUser.uid : null),
  async login(user, password) {
    const u0 = String(user).trim().toLowerCase(), email = u0.includes('@') ? u0 : `${u0}@${DOMAIN}`;
    let cred;
    try { cred = await withTimeout(signInWithEmailAndPassword(auth, email, password), 25000); }
    catch (e) { throw authMessage(e); }
    const p = await profile(cred.user.uid).catch(() => null);
    if (!p || p.aktif === false) {
      await signOut(auth).catch(() => {});
      throw p ? fail('inactive', 'Akun ini dinonaktifkan. Hubungi admin utama.') : fail('not_pic', 'Akun ini belum terdaftar sebagai PIC. Hubungi admin utama.');
    }
    return { uid: cred.user.uid, nama: p.nama || user, user: p.user || user, ...(p.pjk3 === 'jabar' ? { pjk3: 'jabar' } : {}) };
  },
  async logout() { await signOut(auth); },
  // cek profil (akun masih aktif?) – mengembalikan null bila dihapus
  profile,
  async changePassword(oldPassword, newPassword) {
    const u = auth.currentUser;
    if (!u) throw fail('session', 'Sesi berakhir. Silakan masuk lagi.');
    try {
      await withTimeout(reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, oldPassword)), 20000);
      await withTimeout(updatePassword(u, newPassword), 20000);
    } catch (e) { throw authMessage(e); }
  },
  async kegiatan() {
    const u = auth.currentUser; if (!u) throw fail('session', 'Sesi berakhir.');
    const snap = await withTimeout(get(ref(db, `${ROOT}/dh_kegiatan`)), 40000);
    return snap.val() || {};
  },
  // pendengar realtime: perubahan dari aplikasi Daftar Hadir (web) sampai dalam hitungan detik. Mengembalikan fungsi untuk berhenti.
  watchKegiatan(cb, errCb) {
    if (!auth.currentUser) throw fail('session', 'Sesi berakhir.');
    return onValue(ref(db, `${ROOT}/dh_kegiatan`), (snap) => cb(snap.val() || {}), (e) => { if (errCb) errCb(e); });
  },
  /* kegiatan AKTIF saja (2026-12-27): hari terakhir >= akhirMin ATAU baru diubah (upd >= updMin). Dulu seluruh dh_kegiatan (semua kegiatan sejak awal).
     Butuh ".indexOn": ["akhir", "upd"] di aturan dh_kegiatan agar server yang menyaring (tanpa indeks tetap jalan, tetapi diunduh semua). */
  watchKegiatanAktif(akhirMin, updMin, cb, errCb) {
    if (!auth.currentUser) throw fail('session', 'Sesi berakhir.');
    const base = ref(db, `${ROOT}/dh_kegiatan`); let A = null, B = null;
    const kirim = () => { if (A && B) cb({ ...A, ...B }); };
    const o1 = onValue(query(base, orderByChild('akhir'), startAt(akhirMin)), (snap) => { A = snap.val() || {}; kirim(); }, (e) => { if (errCb) errCb(e); });
    const o2 = onValue(query(base, orderByChild('upd'), startAt(updMin)), (snap) => { B = snap.val() || {}; kirim(); }, (e) => { if (errCb) errCb(e); });
    return () => { try { o1(); } catch (e) { } try { o2(); } catch (e) { } };
  },
  // penanda kegiatan yang dihapus admin (kecil): dipakai untuk membuang kegiatan dari HP tanpa mengunduh seluruh dh_kegiatan
  watchSampah(cb, errCb) { return onValue(ref(db, `${ROOT}/dh_sampah`), (snap) => cb(snap.val() || {}), (e) => { if (errCb) errCb(e); }); },
  // penanda dari admin web per kegiatan: dh_adm/{kid} = { fin: true|false, t: ms }. fin=true: kegiatan diselesaikan paksa (hilang dari daftar); fin=false: dikembalikan ke APK untuk dilengkapi.
  watchAdm(cb, errCb) {
    if (!auth.currentUser) throw fail('session', 'Sesi berakhir.');
    return onValue(ref(db, `${ROOT}/dh_adm`), (snap) => cb(snap.val() || {}), (e) => { if (errCb) errCb(e); });
  },
  // selisih jam server dengan jam HP (ms): dipakai agar penanda waktu isian dari HP / akun berbeda sebanding (jam HP sering meleset)
  offset() { return new Promise(res => { let done = false; const t = setTimeout(() => { if (!done) { done = true; res(0); } }, 4000); try { onValue(ref(db, '.info/serverTimeOffset'), s => { if (!done) { done = true; clearTimeout(t); res(+s.val() || 0); } }, () => { if (!done) { done = true; clearTimeout(t); res(0); } }, { onlyOnce: true }); } catch (e) { if (!done) { done = true; clearTimeout(t); res(0); } } }); },
  async hasil(kid) { const u = auth.currentUser; if (!u) throw fail('session', 'Sesi berakhir.'); return (await withTimeout(get(ref(db, `${ROOT}/dh_hasil/${kid}/${u.uid}`)), 20000)).val(); },
  async wmSt(kid) { return (await withTimeout(get(ref(db, `${ROOT}/dh_wmedia_st/${kid}`)), 30000)).val() || {}; }, // sidik gambar yang hanya ada di website
  async wmOne(kid, key) { return (await withTimeout(get(ref(db, `${ROOT}/dh_wmedia/${kid}/${key}`)), 60000)).val() || ''; },
  async mediaOne(kid, key) { return (await withTimeout(get(ref(db, `${ROOT}/dh_media/${kid}/${key}`)), 60000)).val() || ''; }, // satu gambar (pratinjau foto dari akun PIC lain)
  async nilaiSt(kid) { return (await withTimeout(get(ref(db, `${ROOT}/dh_nilai_st/${kid}`)), 20000)).val() || 0; }, // penanda: ada nilai baru dari link narasumber
  async nilaiPub(kid, node) { await withTimeout(set(ref(db, `${ROOT}/dh_nilai/${kid}`), { ...node, upd: Date.now() }), 30000); }, // PIC ikut menerbitkan daftar nama untuk link narasumber (bila website belum)
  async nilaiIn(kid) { return (await withTimeout(get(ref(db, `${ROOT}/dh_nilai_in/${kid}`)), 30000)).val() || {}; },
  async selfieSt(kid) { return (await withTimeout(get(ref(db, `${ROOT}/dh_selfie_st/${kid}`)), 30000)).val() || {}; }, // penanda selfie peserta (untuk pratinjau Word)
  // PIC menghapus selfie peserta: penanda dibuang lebih dulu (peserta langsung bisa selfie ulang), lalu fotonya; catatan hapus dibaca website agar salinan di Daftar Hadir ikut terhapus
  async selfieDel(kid, key) { await withTimeout(set(ref(db, `${ROOT}/dh_selfie_del/${kid}/${key}`), Date.now()), 20000); await withTimeout(remove(ref(db, `${ROOT}/dh_selfie_st/${kid}/${key}`)), 30000); await withTimeout(remove(ref(db, `${ROOT}/dh_selfie_foto/${kid}/${key}`)), 30000); },
  async selfieOne(kid, key) { return (await withTimeout(get(ref(db, `${ROOT}/dh_selfie_foto/${kid}/${key}`)), 60000)).val() || ''; },
  async media(kid) { return (await withTimeout(get(ref(db, `${ROOT}/dh_media/${kid}`)), 120000)).val() || {}; },
  // gambar disimpan dengan kunci tetap, jadi kirim ulang menimpa data yang sama
  // Gambar yang kirimnya kena batas waktu tetap berada di antrean kiriman Firebase. Percobaan berikutnya memakai kiriman yang SAMA (tidak menambah antrean baru),
  // dan batas waktu mengikuti ukuran gambar, supaya di sinyal lemah gambar akhirnya tuntas (tidak terus mengulang dari nol).
  async putMedia(kid, key, dataUrl) {
    const id = kid + '/' + key; let rec = MEDIA_SENDING.get(id);
    if (!rec || rec.v !== dataUrl) {
      const p = set(ref(db, `${ROOT}/dh_media/${kid}/${key}`), dataUrl), rm = () => { if (MEDIA_SENDING.get(id) === rec) MEDIA_SENDING.delete(id); };
      rec = { v: dataUrl, p }; MEDIA_SENDING.set(id, rec); p.then(rm, rm);
    }
    await withTimeout(rec.p, Math.min(300000, Math.max(90000, Math.round(String(dataUrl).length / 2) )));
  },
  // Informasi Umum beranda: foto dokumentasi hari terakhir tanpa watermark -> dh_info_foto/{kid}/{kunci}; ringkasan -> dh_info/{kid}/{uid} (null = hapus)
  async infoPut(kid, info, put, del) {
    const u = auth.currentUser; if (!u) throw fail('session', 'Sesi berakhir.');
    for (const [key, v] of Object.entries(put || {})) await withTimeout(set(ref(db, `${ROOT}/dh_info_foto/${kid}/${key}`), v), Math.min(300000, Math.max(90000, Math.round(String(v).length / 2))));
    for (const key of (del || [])) await withTimeout(remove(ref(db, `${ROOT}/dh_info_foto/${kid}/${key}`)), 30000);
    await withTimeout(info ? set(ref(db, `${ROOT}/dh_info/${kid}/${u.uid}`), clean(info)) : remove(ref(db, `${ROOT}/dh_info/${kid}/${u.uid}`)), 30000);
  },
  // kirim hanya bagian yang berubah (2026-12-27): up = peta path -> nilai (null = hapus), path relatif terhadap dh_hasil/{kid}/{uid}
  async patchHasil(kid, up) { await withTimeout(update(ref(db, `${ROOT}/dh_hasil/${kid}/${auth.currentUser.uid}`), clean({ ...up, picUid: auth.currentUser.uid })), 30000); },
  async putHasil(kid, hasil) { await withTimeout(set(ref(db, `${ROOT}/dh_hasil/${kid}/${auth.currentUser.uid}`), clean({ ...hasil, picUid: auth.currentUser.uid })), 30000); },
  // Link tanda tangan narasumber (halaman ruangk3.com/narasumber/): info baris -> dh_nara/{kid}/{key}; TTD -> dh_nara_ttd; penanda waktu -> dh_nara_st
  async naraPub(kid, key, info) { await withTimeout(set(ref(db, `${ROOT}/dh_nara/${kid}/${key}`), clean({ ...info, upd: Date.now() })), 30000); },
  async naraTtd(kid, key) { return (await withTimeout(get(ref(db, `${ROOT}/dh_nara_ttd/${kid}/${key}`)), 40000)).val(); },
  async naraReset(kid, key) { await Promise.all([remove(ref(db, `${ROOT}/dh_nara_ttd/${kid}/${key}`)), remove(ref(db, `${ROOT}/dh_nara_st/${kid}/${key}`))].map(p => p.catch(() => {}))); },
  async naraCabut(kid, key) { await Promise.all([remove(ref(db, `${ROOT}/dh_nara/${kid}/${key}`)), remove(ref(db, `${ROOT}/dh_nara_ttd/${kid}/${key}`)), remove(ref(db, `${ROOT}/dh_nara_st/${kid}/${key}`))].map(p => p.catch(() => {}))); },
  // Link foto dokumentasi (halaman ruangk3.com/foto/): info -> dh_foto/{kid}; foto -> dh_foto_in/{kid}/{kunci}; penanda -> dh_foto_st/{kid}/{kunci}
  // Klaim = transaksi yang membuang penanda: hanya satu akun yang menang (committed), jadi foto tidak dobel.
  async fotoPub(kid, info) { await withTimeout(set(ref(db, `${ROOT}/dh_foto/${kid}`), clean({ ...info, upd: Date.now() })), 30000); },
  watchFoto(cb, errCb) { return onValue(ref(db, `${ROOT}/dh_foto_st`), (snap) => cb(snap.val() || {}), (e) => { if (errCb) errCb(e); }); },
  async fotoStAll() { return (await withTimeout(get(ref(db, `${ROOT}/dh_foto_st`)), 30000)).val() || {}; },
  async fotoOne(kid, key) { return (await withTimeout(get(ref(db, `${ROOT}/dh_foto_in/${kid}/${key}`)), 60000)).val() || ''; },
  async fotoClaim(kid, key) { let ada = false; const r = await withTimeout(runTransaction(ref(db, `${ROOT}/dh_foto_st/${kid}/${key}`), cur => { ada = cur != null; return null; }), 30000); return !!(r && r.committed && ada); }, // dulu 'undefined' saat cache lokal kosong = transaksi batal tanpa bertanya ke server
  async fotoDrop(kid, key) { await withTimeout(remove(ref(db, `${ROOT}/dh_foto_in/${kid}/${key}`)), 30000); },
  // Link tanda tangan peserta (halaman ruangk3.com/ttd/): daftar nama -> dh_ttdp/{kid}/{kl}; TTD -> dh_ttdp_ttd/{kid}/{kl}/{pid~tgl}; penanda waktu -> dh_ttdp_st
  async ttdpPub(kid, kl, info) { await withTimeout(set(ref(db, `${ROOT}/dh_ttdp/${kid}/${kl}`), clean({ ...info, upd: Date.now() })), 30000); },
  async ttdpGet(kid, kl, key) { return (await withTimeout(get(ref(db, `${ROOT}/dh_ttdp_ttd/${kid}/${kl}/${key}`)), 40000)).val(); },
  watchTtdp(cb, errCb) { return onValue(ref(db, `${ROOT}/dh_ttdp_st`), (snap) => cb(snap.val() || {}), (e) => { if (errCb) errCb(e); }); },
  // hasil semua akun PIC (kecil: tanda saja, gambar ada di dh_media): supaya akun PIC lain tampak langsung tanpa menunggu admin membuka website
  // hasil per kegiatan (2026-12-27): pendengar hanya untuk kegiatan aktif; atur(kids) memasang/melepas, hasil kegiatan yang dilepas tetap disimpan
  hasilPer(cb, errCb) {
    const subs = new Map(), acc = {}, got = new Set(); let t = 0;
    const kirim = () => { clearTimeout(t); t = setTimeout(() => cb({ ...acc }), 120); };
    return {
      atur(kids) { const mau = new Set(kids || []);
        for (const [k, off] of [...subs]) if (!mau.has(k)) { try { off(); } catch (e) { } subs.delete(k); got.delete(k); }
        for (const k of mau) if (!subs.has(k)) subs.set(k, onValue(ref(db, `${ROOT}/dh_hasil/${k}`), (snap) => { const v = snap.val(); if (v) acc[k] = v; else delete acc[k]; got.add(k); kirim(); }, (e) => { subs.delete(k); got.delete(k); if (errCb) errCb(e); })); },
      has(k) { return subs.has(k) && got.has(k); }, // hasil kegiatan ini sedang dipantau dan sudah diterima (salinan server terbaru ada di HP)
      awal(obj) { Object.entries(obj || {}).forEach(([k, v]) => { if (v && !subs.has(k)) acc[k] = v; }); }, // kegiatan yang tidak dipantau: pakai data simpanan / unduhan penuh terbaru
      off() { for (const f of subs.values()) { try { f(); } catch (e) { } } subs.clear(); clearTimeout(t); }
    };
  },
  async hasilSemua() { return (await withTimeout(get(ref(db, `${ROOT}/dh_hasil`)), 90000)).val() || {}; }, // sekali (awal / mingguan): hasil semua kegiatan untuk kegiatan lama yang tidak dipantau
  watchHasil(cb, errCb) { return onValue(ref(db, `${ROOT}/dh_hasil`), (snap) => cb(snap.val() || {}), (e) => { if (errCb) errCb(e); }); },
  // cadangan bila aturan Firebase tidak mengizinkan membaca hasil akun lain: pantau hanya hasil akun ini (HP lain dengan akun yang sama tetap sinkron)
  watchHasilOwn(kids, cb) {
    const u = auth.currentUser; if (!u) return () => {}; const acc = {};
    const offs = (kids || []).map(k => onValue(ref(db, `${ROOT}/dh_hasil/${k}/${u.uid}`), (snap) => { const v = snap.val(); if (v) acc[k] = { [u.uid]: v }; else delete acc[k]; cb({ ...acc }); }, () => { }));
    return () => offs.forEach(f => { try { f(); } catch (e) { } });
  },
  watchNara(cb, errCb) { return onValue(ref(db, `${ROOT}/dh_nara_st`), (snap) => cb(snap.val() || {}), (e) => { if (errCb) errCb(e); }); },
};
window.dispatchEvent(new Event('pic-fb-ready'));
