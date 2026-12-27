/* Modul bersama aplikasi Marketing LPMI (marketing/index.html = akun marketing & koordinator, marketing/isi/ = link client tanpa login).
   Data (Firebase RTDB, ROOT): mk_akun/{uid}, mk_jadwal/{jid}, mk_link/{kode} (client + peserta + rujukan berkas Drive),
   mk_ringkas/{jid}/{rid} (tanpa NIK, untuk "Semua peserta"; rid = id acak di mk_link/{kode}/rid, BUKAN kode link agar marketing lain tidak bisa membuka link berisi NIK), mk_pengaturan/drive {url}. Berkas di Google Drive lewat marketing/apps-script/Code.gs. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js';
import { getDatabase, ref } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-database.js';
import { JENIS, J_DAMKAR, J_ANGKAT, KELAS_DAMKAR, PROG_BID, ALAT_GRUP } from './kegiatan.js?v=1';
export { JENIS, KELAS_DAMKAR, PROG_BID, ALAT_GRUP };

export const cfg = { apiKey: 'AIzaSyA2ow2lR4Z3lX7zBcZC5Xg3eWlDm7KNAAg', authDomain: 'portal-k3-bidang-kebakaran.firebaseapp.com', databaseURL: 'https://portal-k3-bidang-kebakaran-default-rtdb.asia-southeast1.firebasedatabase.app', projectId: 'portal-k3-bidang-kebakaran', storageBucket: 'portal-k3-bidang-kebakaran.firebasestorage.app', messagingSenderId: '497833559757', appId: '1:497833559757:web:01c2de15cd5f56dbb18b84' };
export const ROOT = 'artifacts/k3-kebakaran-app-v5/public/data';
export const DOMAIN = 'marketing.ruangk3.com';
export function fb(nama) { const app = initializeApp(cfg, nama); const auth = getAuth(app), db = getDatabase(app); return { app, auth, db, P: p => ref(db, `${ROOT}/${p}`) }; }

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const withTimeout = (p, ms = 20000, pesan = 'Waktu habis. Periksa sinyal lalu coba lagi.') => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error(pesan)), ms))]);
export const kode = (n = 10) => { const c = '23456789ABCDEFGHJKMNPQRSTVWXYZabcdefghjkmnpqrstvwxyz', a = crypto.getRandomValues(new Uint8Array(n)); return [...a].map(x => c[x % c.length]).join(''); };
export const ramahErr = e => { const m = String((e && (e.code || e.message)) || e || ''); return /permission|PERMISSION/.test(m) ? 'Akses ditolak server (aturan Firebase belum dipasang atau akun tidak berhak).' : /network|offline|Failed to fetch|unavailable/i.test(m) ? 'Tidak ada sinyal. Coba lagi saat internet tersambung.' : (e && e.message) || m; };

/* ---------- tanggal ---------- */
export const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const ZONA = { WIB: 7, WITA: 8, WIT: 9 };
const ymd = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? [+m[1], +m[2] - 1, +m[3]] : null; };
export const tglPanjang = iso => { const d = ymd(iso); return d ? `${d[2]} ${BULAN[d[1]]} ${d[0]}` : ''; };
export function rentang(a, b, pendek) {
  const x = ymd(a), y = ymd(b) || x; if (!x) return '';
  const B = pendek ? BLN : BULAN, D = '\u2013';
  if (x[0] === y[0] && x[1] === y[1]) return x[2] === y[2] ? `${x[2]} ${B[x[1]]} ${x[0]}` : `${x[2]}${D}${y[2]} ${B[x[1]]} ${x[0]}`;
  return `${x[2]} ${B[x[1]]}${x[0] !== y[0] ? ' ' + x[0] : ''} ${D} ${y[2]} ${B[y[1]]} ${y[0]}`;
}
export const hariRentang = (a, b) => { const x = ymd(a), y = ymd(b) || x; if (!x) return ''; return x[1] === y[1] && x[0] === y[0] ? (x[2] === y[2] ? `${x[2]}` : `${x[2]}\u2013${y[2]}`) : `${x[2]}/${x[1] + 1}\u2013${y[2]}/${y[1] + 1}`; };
/** Link client tertutup H-1 pukul 00.00 waktu setempat kegiatan (cap waktu mutlak). */
export function tutupDari(mulai, zona) { const d = ymd(mulai); if (!d) return 0; return Date.UTC(d[0], d[1], d[2] - 1, 0, 0) - (ZONA[zona] ?? 8) * 36e5; }
export function batasTxt(tutup, zona) {
  if (!tutup) return '';
  const off = (ZONA[zona] ?? 8) * 36e5, t = new Date(tutup - 60000 + off);
  return `${t.getUTCDate()} ${BULAN[t.getUTCMonth()]} ${t.getUTCFullYear()} pukul 23.59 ${zona || 'WITA'}`;
}
/** waktu (ms) -> "25 Desember 2026 pukul 10.12 WITA" menurut zona kegiatan */
export function waktuTxt(ms, zona) {
  if (!ms) return '';
  const t = new Date(+ms + (ZONA[zona] ?? 8) * 36e5), p = n => String(n).padStart(2, '0');
  return `${t.getUTCDate()} ${BULAN[t.getUTCMonth()]} ${t.getUTCFullYear()} pukul ${p(t.getUTCHours())}.${p(t.getUTCMinutes())} ${zona || 'WITA'}`;
}
/** client sudah menekan "Submit seluruh peserta" (mk_link.selesai = waktu submit) */
export const tersubmit = l => !!(l && +l.selesai);
/* Running dari aplikasi marketing (koordinator): permintaan kecil mk_runreq/{jid} = {pjk3: 'lpmi'|'jabar', d, t, by, nama} diproses panel admin web PJK3 itu
   (Admin Utama / LPMI01 untuk 'lpmi', Admin Utama / LPMI02 untuk 'jabar') -> kegiatan baru di Input Kegiatan Daftar Hadir, lalu mk_jadwal/{jid}/run. */
/* Tanggal kegiatan dipilih satu per satu (2026-12-27, seperti Input Kegiatan Daftar Hadir): jadwal.hari = ['YYYY-MM-DD', ...] terurut, mulai/selesai = tanggal pertama/terakhir.
   Jadwal lama tanpa hari = semua tanggal mulai..selesai. */
export const MAKS_HARI = 35;
export function hariJadwal(j) {
  j = j || {}; const h = Array.isArray(j.hari) ? j.hari : typeof j.hari === 'string' ? j.hari.split(',') : null;
  if (h && h.filter(Boolean).length) return [...new Set(h.filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x)))].sort();
  const out = []; if (!j.mulai) return out;
  for (let t = new Date(j.mulai + 'T00:00:00Z'), e = new Date((j.selesai || j.mulai) + 'T00:00:00Z'); t <= e && out.length < MAKS_HARI; t.setUTCDate(t.getUTCDate() + 1)) out.push(t.toISOString().slice(0, 10));
  return out;
}
export const PJK3_RUN = { lpmi: 'PJK3 LPMI', jabar: 'PJK3 LPMI JAWA BARAT' };
export function runPayload(j, jid, links) { // data kegiatan untuk Daftar Hadir (TANPA NIK & berkas)
  const ps = []; (links || []).forEach(l => pesertaList(l).forEach(x => { const jj = l.jadwal || j; ps.push({ nama: x.nama || '', pt: x.pt || l.pt || '', kelas: kelasPeserta(x, jj), alat: x.alat || '', kls: x.kls || '', hp: x.hp || '', mk: l.mkNama || '', top: topTxt(l), mkp: (l.rid || '') + '/' + x.id }); }));
  return { jid, jenis: j.jenis || 'lain', kelasDamkar: j.kelasDamkar || '', prog: j.prog || [], nama: j.nama || '', mulai: j.mulai, selesai: j.selesai || j.mulai, hari: hariJadwal(j), tempat: j.tempat || '', zona: j.zona || 'WITA', peserta: ps };
}
export const tertutup = l => !!l && Date.now() >= (+l.tutup || 0);

/* ---------- persyaratan & kelengkapan ---------- */
export const SYARAT = [['ktp', 'Upload KTP'], ['foto', 'Pas foto background merah'], ['ijazah', 'Ijazah'], ['sk', 'Surat keterangan aktif bekerja'], ['pakta', 'Pakta integritas']];
export const SYARAT_AWAL = { ktp: true, foto: true, ijazah: true, sk: true, pakta: true };
/* Persyaratan TAMBAHAN yang dicentang manual koordinator per jadwal (mis. kegiatan Ahli K3). Lima persyaratan di SYARAT selalu wajib. */
export const SYARAT_OPSI = [['sehat', 'Surat keterangan sehat'], ['cv', 'Curriculum Vitae (CV)']];
/* Format dokumen tetap (berkas Word di marketing/format/), dipakai semua jadwal: client mengunduh, mengisi, menandatangani, lalu mengunggah hasilnya. */
export const FORMAT_DOK = { pakta: new URL('format/Pakta-Integritas-LPMI.docx', import.meta.url).href, surat: new URL('format/SPTJM-Ijazah-Fotokopi.docx', import.meta.url).href };
export const BERKAS = {
  ktp: ['KTP', 'Foto jelas, tidak terpotong'],
  foto: ['Pas foto', 'Latar belakang merah'],
  ijazah: ['Scan ijazah asli', 'Berwarna, bukan hitam putih'],
  ijazahKopi: ['Fotokopi legalisir', 'Berwarna, bukan hitam putih'],
  surat: ['Surat pernyataan tanggung jawab mutlak (SPTJM)', 'Ikuti contoh, tanda tangani, lalu unggah'],
  sk: ['Surat keterangan aktif bekerja', 'Dari perusahaan'],
  pakta: ['Pakta integritas', 'Unduh, tanda tangani, lalu unggah'],
  sehat: ['Surat keterangan sehat', 'Dari dokter / fasilitas kesehatan'],
  cv: ['Curriculum Vitae (CV)', 'Riwayat hidup peserta']
};
export const syaratOn = j => { const s = (j && j.syarat) || {}; return { ...SYARAT_AWAL, sehat: s.sehat, cv: s.cv }; }; // 5 wajib selalu aktif; sehat/cv: true/false dari jadwal (undefined = jadwal lama -> otomatis Ahli K3)
/** daftar jenis berkas wajib untuk peserta p pada jadwal j */
/* Format berkas (juga ditegakkan Apps Script): pas foto JPG/PNG, KTP PDF/JPG/PNG, lainnya PDF (foto yang dipilih otomatis dijadikan PDF). */
export const FORMAT = { foto: 'img', ktp: 'any', ijazah: 'pdf', surat: 'pdf', sk: 'pdf', pakta: 'pdf', sehat: 'pdf', cv: 'pdf' };
export const FORMAT_TXT = { img: 'JPG/PNG', any: 'PDF/JPG/PNG', pdf: 'PDF' };
/** kegiatan Ahli K3 (semua bidang): wajib surat keterangan sehat + CV (dari judul per peserta, mis. program/alat Ahli, atau judul jadwal) */
export const butuhAhli = (p, j) => /\bAHLI\b/i.test((p && j ? judulKelas(p, j) : '') || judulJadwal(j || {}) || (j && j.nama) || '');
export function wajib(p, j) { const s = syaratOn(j), w = ['ktp', 'foto', 'ijazah', 'sk', 'pakta'].filter(k => s[k]); if (s.ijazah && p && p.ijazah === 'kopi') w.splice(w.indexOf('ijazah') + 1, 0, 'surat'); const ah = butuhAhli(p, j); if (s.sehat ?? ah) w.push('sehat'); if (s.cv ?? ah) w.push('cv'); return w; }
/* Kursor setelah render ulang: kolom yang diformat otomatis (tanggal lahir menambah '/', NIK membuang selain angka) mengubah panjang teks,
   jadi posisi kursor dihitung dari jumlah huruf/angka di depannya, bukan indeks lama (dulu kursor melompat ke tempat yang salah). */
const ISI_RX = /[0-9A-Za-z]/;
export function kursorPulih(n, lama, pos) {
  if (!n || pos == null || !n.setSelectionRange) return;
  const v = n.value; let c = pos;
  if (v !== lama) { if (pos >= String(lama).length) c = v.length; // mengetik di akhir: kursor tetap di akhir
    else { const k = [...String(lama).slice(0, pos)].filter(x => ISI_RX.test(x)).length; c = 0; for (let i = 0, m = 0; i < v.length && m < k; i++) { if (ISI_RX.test(v[i])) m++; c = i + 1; } } }
  try { n.setSelectionRange(c, c); } catch (e) { }
}
export const DATA_WAJIB = [['nik', 'NIK'], ['nama', 'nama peserta'], ['tempat', 'tempat lahir'], ['tgl', 'tanggal lahir'], ['hp', 'no. HP'], ['pt', 'nama perusahaan'], ['alamat', 'alamat perusahaan']];
/* No. HP / WhatsApp peserta: wajib untuk peserta yang didaftarkan sejak fitur ini ada (peserta lama tetap dianggap lengkap tanpa no. HP). */
export const HP_SEJAK = Date.parse('2026-12-25T12:00:00Z');
export const hpOk = v => /^(0|62)8\d{7,12}$/.test(String(v || ''));
const hpWajib = p => !p.t0 || +p.t0 >= HP_SEJAK;
/* Time of payment (TOP) per client: mk_link/{kode}/top = {termin, ket, jt (YYYY-MM-DD), t, by}. Jatuh tempo bawaan dihitung dari tanggal kegiatan. */
export const TERMIN = [['cash', 'Cash / lunas sebelum kegiatan'], ['7', '7 hari setelah kegiatan'], ['14', '14 hari setelah kegiatan'], ['30', '30 hari setelah kegiatan'], ['45', '45 hari setelah kegiatan'], ['60', '60 hari setelah kegiatan'], ['lain', 'Lainnya (tulis sendiri)']];
export function jtBawaan(termin, j) { j = j || {}; if (!termin || termin === 'lain') return ''; if (termin === 'cash') return j.mulai || ''; const d = new Date((j.selesai || j.mulai) + 'T00:00:00Z'); if (isNaN(d)) return ''; d.setUTCDate(d.getUTCDate() + +termin); return d.toISOString().slice(0, 10); }
export const tglIndo = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); return m ? `${+m[3]} ${BULAN[+m[2] - 1]} ${m[1]}` : ''; };
export function topTxt(l) { const t = l && l.top; if (!t || !t.termin) return ''; const n = t.termin === 'lain' ? (t.ket || 'Lainnya') : (TERMIN.find(x => x[0] === t.termin) || [, t.termin])[1]; return n + (t.jt ? ' · jatuh tempo ' + tglIndo(t.jt) : ''); }
export const nikOk = v => /^\d{16}$/.test(String(v || ''));
export function tglOk(t) { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(t || '')); if (!m) return false; const d = new Date(+m[3], +m[2] - 1, +m[1]); return d.getDate() === +m[1] && d.getMonth() === +m[2] - 1 && +m[3] >= 1900 && d < new Date(); }
/* ---------- nama kegiatan & kelas (sama dengan Input Kegiatan Daftar Hadir, marketing/kegiatan.js) ----------
   Jadwal: jenis (damkar|angkat|b3|ptp|pubt|kesehatan|ketinggian|listrik|konstruksi|lain), kelasDamkar, prog[] (program yang dipilih koordinator).
   Peserta: kelas = label kelas seperti peserta Daftar Hadir ("Forklift Kelas 2", "Operator Motor Diesel", "Petugas Kimia"); alat/kls untuk PAPA. */
export const ALAT_KLS = Object.fromEntries(ALAT_GRUP.flatMap(g => g[1]).filter(x => x[1].length).map(x => [x[0], x[1]]));
export const ALAT_SEMUA = ALAT_GRUP.flatMap(g => g[1]).map(x => x[0]);
export const alatLabel = (k, kls) => kls ? `${k} Kelas ${kls}` : k;
const angkatLabel = k => { const u = String(k).toUpperCase(); return /^(AHLI|TEKNISI|TRAINER|SUPERVISI)\b/.test(u) ? u : /RIGGER/.test(u) ? 'JURU IKAT ' + u : 'OPERATOR ' + u; };
export function judulJadwal(j) {
  const t = j.jenis || '';
  if (t === 'damkar') return j.kelasDamkar ? `${J_DAMKAR} (KELAS ${j.kelasDamkar})` : J_DAMKAR;
  if (t === 'angkat') return J_ANGKAT;
  if (PROG_BID[t]) { const ps = t === 'ptp' ? [] : (j.prog || []); return ps.length ? `${PROG_BID[t].j} (${ps.map(x => String(x).toUpperCase()).join(' / ')})` : PROG_BID[t].j; }
  return String(j.nama || '').trim().toUpperCase();
}
/** pilihan kelas per peserta: {mode:'alat'} PAPA, {mode:'prog', grup|list} PTP / bidang dengan >1 program; null bila tidak perlu (Damkar, 1 program, Lainnya) */
export function pilihanKelas(j) {
  const t = j && j.jenis;
  if (t === 'angkat') return { mode: 'alat' };
  if (t === 'ptp') return { mode: 'prog', grup: PROG_BID.ptp.grup || [['Program', PROG_BID.ptp.prog]] };
  if (PROG_BID[t] && (j.prog || []).length > 1) return { mode: 'prog', list: j.prog };
  return null;
}
/** label kelas peserta (yang dipakai Daftar Hadir); program tunggal otomatis */
export function kelasPeserta(p, j) {
  const t = j && j.jenis;
  if (t === 'angkat') return p.alat ? alatLabel(p.alat, ALAT_KLS[p.alat] ? p.kls : '') : '';
  if (PROG_BID[t]) { if (t !== 'ptp' && (j.prog || []).length === 1) return j.prog[0]; return p.kelas || ''; }
  if (t === 'damkar') return j.kelasDamkar ? 'Kelas ' + j.kelasDamkar : '';
  return '';
}
export const judulKelas = (p, j) => { const t = j && j.jenis, k = kelasPeserta(p, j); if (!k) return ''; if (t === 'angkat') return `${J_ANGKAT} (${angkatLabel(k)})`; if (PROG_BID[t]) return `${PROG_BID[t].j} (${k.toUpperCase()})`; return k; };
export function kurangData(p, j) {
  const out = DATA_WAJIB.filter(([k]) => k === 'nik' ? !nikOk(p.nik) : k === 'tgl' ? !tglOk(p.tgl) : k === 'hp' ? hpWajib(p) && !hpOk(p.hp) : !String(p[k] || '').trim()).map(x => x[1]);
  const pk = pilihanKelas(j);
  if (pk && pk.mode === 'alat' && (!p.alat || (ALAT_KLS[p.alat] && !(ALAT_KLS[p.alat] || []).includes(p.kls)))) out.unshift(p.alat ? 'kelas alat' : 'jenis alat');
  if (pk && pk.mode === 'prog' && !p.kelas) out.unshift('program');
  return out;
}
/** isi satu kolom formulir peserta (NIK angka saja, tanggal HH/BB/TTTT, alat/kelas/program apa adanya, lainnya huruf besar) */
export function isiKolom(p, f, v) {
  if (f === 'nik') p.nik = String(v).replace(/\D/g, '').slice(0, 16);
  else if (f === 'hp') { let d = String(v).replace(/\D/g, ''); if (d.startsWith('628')) d = '0' + d.slice(2); p.hp = d.slice(0, 15); }
  else if (f === 'tgl') { const d = String(v).replace(/\D/g, '').slice(0, 8); p.tgl = [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/'); }
  else if (f === 'alat') { p.alat = v; if (!(ALAT_KLS[v] || []).includes(p.kls)) p.kls = ''; }
  else if (f === 'kls' || f === 'kelas') p[f] = v;
  else p[f] = String(v).toUpperCase();
}
export function kurangBerkas(p, j) { const b = (p && p.berkas) || {}; return wajib(p, j).filter(k => !(b[k] && b[k].id)); }
export const lengkap = (p, j) => !kurangData(p, j).length && !kurangBerkas(p, j).length;
export const labelBerkas = (k, p) => (k === 'ijazah' && p && p.ijazah === 'kopi' ? BERKAS.ijazahKopi : BERKAS[k])[0];
export const pesertaList = l => Object.entries((l && l.peserta) || {}).map(([id, p]) => ({ id, ...p })).sort((a, b) => (a.t0 || 0) - (b.t0 || 0) || String(a.nama).localeCompare(String(b.nama)));
/** ringkasan tanpa NIK untuk mk_ringkas/{jid}/{kode} */
export function ringkas(l) { const ps = {}; pesertaList(l).forEach(p => { ps[p.id] = { nama: p.nama || '', ok: lengkap(p, l.jadwal) ? 1 : 0 }; }); return { pt: l.pt || '', mk: l.mk || '', mkNama: l.mkNama || '', n: Object.keys(ps).length, peserta: ps, t: Date.now() }; }

/* ---------- berkas ---------- */
/* Semua berkas yang dikirim ke Drive dikompres otomatis sampai < 2 MB (foto: JPEG diperkecil bertahap; PDF > 2 MB: tiap halaman dirender ulang
   jadi gambar JPEG lewat pdf.js). Berkas asli boleh sampai 30 MB. Pustaka PDF (marketing/vendor/) hanya dimuat saat dibutuhkan. */
export const MAX_BERKAS = 30 * 1024 * 1024, TARGET_BERKAS = 1950 * 1024;
const bacaUrl = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('Berkas tidak bisa dibaca')); r.readAsDataURL(f); });
export const ukuranData = u => { const i = String(u).indexOf(','); return Math.floor((String(u).length - i - 1) * 3 / 4); };
const keBytes = u => { const b = atob(String(u).split(',')[1]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
const keUrl = (bytes, mime) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return `data:${mime};base64,` + btoa(s); };
const VENDOR = n => new URL('vendor/' + n, import.meta.url).href, MUAT = {};
function muatJs(n, glob) {
  if (window[glob]) return Promise.resolve(window[glob]);
  return MUAT[n] || (MUAT[n] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = VENDOR(n); s.onload = () => window[glob] ? res(window[glob]) : rej(new Error('Pustaka PDF tidak bisa dipakai')); s.onerror = () => { delete MUAT[n]; s.remove(); rej(new Error('Pustaka PDF gagal dimuat. Periksa sinyal lalu coba lagi.')); }; document.head.appendChild(s); }));
}
async function pdfjs() { const L = await muatJs('pdf.min.js', 'pdfjsLib'); L.GlobalWorkerOptions.workerSrc = VENDOR('pdf.worker.min.js'); return L; }
const pdfLib = () => muatJs('pdf-lib.min.js', 'PDFLib');
const bukaGambar = url => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Foto tidak bisa dibuka')); i.src = url; });
function kanvas(src, w, h, sisi) { const sc = Math.min(1, sisi / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * sc)); c.height = Math.max(1, Math.round(h * sc)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0, c.width, c.height); return c; }
/** foto -> JPEG < batas (sisi terpanjang & kualitas diturunkan bertahap) */
async function fotoKecil(url, batas = TARGET_BERKAS) {
  const im = await bukaGambar(url);
  for (const sisi of [2000, 1600, 1300, 1100, 900]) { const c = kanvas(im, im.width, im.height, sisi); for (const q of [0.85, 0.72, 0.6, 0.5]) { const o = c.toDataURL('image/jpeg', q); if (ukuranData(o) <= batas) return { url: o, w: c.width, h: c.height }; } }
  throw new Error('Foto tidak bisa dikecilkan di bawah 2 MB. Foto ulang dengan resolusi lebih kecil.');
}
/** JPEG (dataUrl) -> PDF A4 (tanpa pustaka); hal = [{url, w, h}] satu gambar per halaman */
function jpegKePdf(hal) {
  const PW = 595.28, PH = 841.89, M = 24, enc = new TextEncoder(), parts = [], offs = []; let len = 0;
  const add = d => { const u = typeof d === 'string' ? enc.encode(d) : d; parts.push(u); len += u.length; };
  const n = hal.length, kids = hal.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  const obj = (no, body) => { offs[no] = len; add(`${no} 0 obj\n`); body(); add('\nendobj\n'); };
  add('%PDF-1.4\n');
  obj(1, () => add('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => add(`<< /Type /Pages /Kids [${kids}] /Count ${n} >>`));
  hal.forEach((h, i) => {
    const pg = 3 + i * 3, im = pg + 1, ct = pg + 2, img = keBytes(h.url), land = h.w > h.h, W = land ? PH : PW, H = land ? PW : PH;
    const sc = Math.min((W - 2 * M) / h.w, (H - 2 * M) / h.h), dw = h.w * sc, dh = h.h * sc, isi = `q ${dw.toFixed(2)} 0 0 ${dh.toFixed(2)} ${((W - dw) / 2).toFixed(2)} ${((H - dh) / 2).toFixed(2)} cm /Im0 Do Q`;
    obj(pg, () => add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${ct} 0 R >>`));
    obj(im, () => { add(`<< /Type /XObject /Subtype /Image /Width ${h.w} /Height ${h.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>\nstream\n`); add(img); add('\nendstream'); });
    obj(ct, () => add(`<< /Length ${isi.length} >>\nstream\n${isi}\nendstream`));
  });
  const tot = 3 + n * 3, xref = len;
  add(`xref\n0 ${tot}\n0000000000 65535 f \n${Array.from({ length: tot - 1 }, (_, i) => String(offs[i + 1]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${tot} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  const all = new Uint8Array(len); let o = 0; parts.forEach(u => { all.set(u, o); o += u.length; });
  return keUrl(all, 'application/pdf');
}
/** PDF > 2 MB -> tiap halaman dirender ulang jadi JPEG (resolusi & kualitas diturunkan bertahap) sampai < 2 MB. Jumlah halaman tetap. */
export async function kompresPdf(url, batas = TARGET_BERKAS) {
  if (ukuranData(url) <= batas) return url;
  const L = await pdfjs(); let doc;
  try { doc = await L.getDocument({ data: keBytes(url) }).promise; } catch (e) { throw new Error(/password/i.test(e && e.name || '') ? 'PDF dikunci kata sandi. Buka kuncinya dulu atau unggah versi tanpa kata sandi.' : 'PDF tidak bisa dibaca. Coba simpan ulang PDF-nya.'); }
  const n = doc.numPages, cv = [];
  try {
    for (const [sisi, q] of [[1700, 0.72], [1400, 0.62], [1150, 0.55], [950, 0.5], [800, 0.45]]) {
      const hal = []; let tot = 0;
      for (let i = 1; i <= n; i++) {
        if (!cv[i]) { const pg = await doc.getPage(i), v0 = pg.getViewport({ scale: 1 }), sc = Math.min(2.2, 1700 / Math.max(v0.width, v0.height)), vp = pg.getViewport({ scale: sc }), c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); await pg.render({ canvasContext: x, viewport: vp }).promise; cv[i] = c; }
        const c = kanvas(cv[i], cv[i].width, cv[i].height, sisi), o = c.toDataURL('image/jpeg', q); tot += ukuranData(o); hal.push({ url: o, w: c.width, h: c.height });
        if (tot > batas) break;
      }
      if (tot <= batas && hal.length === n) return jpegKePdf(hal);
    }
  } finally { try { doc.destroy(); } catch (e) { } }
  throw new Error(`PDF terlalu besar untuk dikecilkan di bawah 2 MB (${n} halaman). Kurangi jumlah halaman atau pindai ulang dengan resolusi lebih kecil.`);
}
/** Gabung beberapa berkas (PDF / JPG / PNG, dataUrl) jadi satu PDF berurutan, dikompres < 2 MB. → {data, hal: [jumlah halaman tiap bagian]} */
export async function gabungPdf(bagian) {
  const P = await pdfLib(), doc = await P.PDFDocument.create(), hal = [];
  for (const u of bagian) {
    const mime = /^data:([^;,]+)/.exec(u)[1], b = keBytes(u);
    if (/pdf/.test(mime)) { const src = await P.PDFDocument.load(b, { ignoreEncryption: true }), ps = await doc.copyPages(src, src.getPageIndices()); ps.forEach(p => doc.addPage(p)); hal.push(ps.length); }
    else { const im = /png/.test(mime) ? await doc.embedPng(b) : await doc.embedJpg(b), land = im.width > im.height, W = land ? 841.89 : 595.28, H = land ? 595.28 : 841.89, sc = Math.min((W - 48) / im.width, (H - 48) / im.height), pg = doc.addPage([W, H]); pg.drawImage(im, { x: (W - im.width * sc) / 2, y: (H - im.height * sc) / 2, width: im.width * sc, height: im.height * sc }); hal.push(1); }
  }
  return { data: await kompresPdf(keUrl(await doc.save(), 'application/pdf')), hal };
}
/** Ambil halaman [dari, sampai) dari PDF gabungan (untuk mengganti salah satu bagian). */
export async function potongPdf(url, dari, sampai) {
  const P = await pdfLib(), src = await P.PDFDocument.load(keBytes(url), { ignoreEncryption: true }), doc = await P.PDFDocument.create();
  const idx = src.getPageIndices().slice(dari, sampai), ps = await doc.copyPages(src, idx); ps.forEach(p => doc.addPage(p));
  return keUrl(await doc.save(), 'application/pdf');
}
/** Siapkan berkas sesuai jenisnya: format diperiksa, foto ke PDF bila jenisnya PDF, semua dikompres < 2 MB. → {data, name} */
export async function siapkanBerkas(file, jenis) {
  if (!file) throw new Error('Pilih berkas dulu');
  const fmt = FORMAT[jenis] || 'any', nm = (BERKAS[jenis] || ['Berkas'])[0], pdf = /pdf/i.test(file.type) || /\.pdf$/i.test(file.name), img = /^image\//.test(file.type), dasar = file.name.replace(/\.[^.]+$/, '');
  if (fmt === 'img' && (pdf || !/^image\/(jpe?g|png)$/i.test(file.type))) throw new Error(nm + ' harus foto JPG/PNG.');
  if (!pdf && !img) throw new Error(nm + (fmt === 'pdf' ? ' harus PDF (atau foto dari HP).' : ' harus PDF atau foto JPG/PNG.'));
  if (file.size > MAX_BERKAS) throw new Error('Berkas terlalu besar (maks. 30 MB sebelum dikompres).');
  const url = await bacaUrl(file);
  if (pdf) return { data: await kompresPdf(url), name: dasar + '.pdf' };
  const kecil = file.size <= TARGET_BERKAS && /jpe?g|png/i.test(file.type);
  if (fmt === 'pdf') return { data: jpegKePdf([await fotoKecil(url, TARGET_BERKAS - 2048)]), name: dasar + '.pdf' }; // foto dari HP -> PDF A4 (lewat kanvas: selalu JPEG RGB)
  if (kecil) return { data: url, name: file.name };
  return { data: (await fotoKecil(url)).url, name: dasar + '.jpg' };
}
/** Ijazah fotokopi + SPTJM disimpan sebagai SATU PDF gabungan (ijazah dulu, lalu SPTJM). Dipakai halaman client & aplikasi marketing.
    o = {drive, key, pid, jenis, d (hasil siapkanBerkas), berkas (berkas peserta saat ini), kopi, auth ({idToken} atau {} untuk client)}.
    → patch berkas {jenis: {id, name, ...}}; bila tergabung, ijazah & surat menunjuk berkas yang sama ({gabung:1, hal}). */
export async function unggahBerkas(o) {
  const { drive, key, pid, jenis, d, berkas = {}, kopi, auth = {} } = o, lain = jenis === 'ijazah' ? 'surat' : 'ijazah', ol = berkas[lain];
  if (kopi && (jenis === 'ijazah' || jenis === 'surat') && ol && ol.id) {
    try {
      const r0 = await api(drive, { action: 'lihat', key, pid, id: ol.id, ...auth });
      let bag = r0.dataUrl;
      if (ol.gabung) { const h = +ol.hal || 0; if (!h) throw new Error('tanpa hal'); bag = await potongPdf(r0.dataUrl, lain === 'ijazah' ? 0 : h, lain === 'ijazah' ? h : undefined); }
      const urut = jenis === 'ijazah' ? [d.data, bag] : [bag, d.data], g = await gabungPdf(urut);
      const r = await api(drive, { action: 'upload', key, pid, jenis: 'ijazah', gabung: 1, data: g.data, name: 'Ijazah + SPTJM.pdf', ...auth });
      if (r.gabung) { const ob = { id: r.id, name: r.name, gabung: 1, hal: g.hal[0] }; return { ijazah: ob, surat: { ...ob } }; }
      return { ijazah: { id: r.id, name: r.name } }; // Apps Script lama: tersimpan sebagai ijazah saja
    } catch (e) { if (/Waktu habis|sinyal|terlalu besar|dikunci|tidak bisa dibaca|dikecilkan|Pustaka/i.test(e.message || '')) throw e; /* Apps Script lama / tidak berhak / tanpa catatan halaman: unggah terpisah seperti dulu */ }
  }
  const r = await api(drive, { action: 'upload', key, pid, jenis, data: d.data, name: d.name, ...auth });
  return { [jenis]: { id: r.id, name: r.name } };
}
/** Panggil Apps Script marketing (POST text/plain: tanpa preflight CORS). */
export async function api(url, body, ms = 120000) {
  if (!url) throw new Error('Penyimpanan berkas (Google Drive) belum diatur. Minta koordinator mengisi URL Apps Script di Pengaturan.');
  let r;
  try { r = await withTimeout(fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' }), ms); }
  catch (e) { throw new Error(/Waktu habis/.test(e.message) ? e.message : 'Tidak ada sinyal. Berkas belum terkirim, coba lagi.'); }
  let j; try { j = await r.json(); } catch (e) { throw new Error('Server berkas tidak menjawab dengan benar. Coba lagi sebentar lagi.'); }
  if (!j.ok) throw new Error(j.error || 'Gagal');
  return j;
}

/* ---------- WhatsApp ---------- */
export const hp62 = h => { let d = String(h || '').replace(/\D/g, ''); if (d.startsWith('0')) d = '62' + d.slice(1); return d; };
export const waUrl = (teks, hp) => `https://wa.me/${hp62(hp)}?text=${encodeURIComponent(teks)}`;
export const linkClient = k => `${location.origin}/marketing/isi/?k=${encodeURIComponent(k)}`;
export function pesanLink(l) { const j = l.jadwal || {}; return `Yth. ${l.pt}, mohon isi data peserta ${j.nama}, ${rentang(j.mulai, j.selesai)}, lewat link berikut. Tidak perlu login. Link bisa diisi sampai ${batasTxt(l.tutup, j.zona)}.\n${linkClient(l.key)}\n${l.mkNama || ''}, LPMI`; }
export function pesanKurang(l, p) { const j = l.jadwal || {}, kb = kurangBerkas(p, j).map(k => labelBerkas(k, p)), kd = kurangData(p, j); return `Yth. ${l.pt}, data peserta ${p.nama || ''} untuk ${j.nama} (${rentang(j.mulai, j.selesai)}) masih kurang: ${kd.concat(kb).join(', ')}. Mohon dilengkapi lewat link berikut sebelum ${batasTxt(l.tutup, j.zona)}.\n${linkClient(l.key)}\n${l.mkNama || ''}, LPMI`; }

/* ---------- Excel (.xlsx tanpa pustaka; semua sel teks agar NIK tidak berubah) ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(files) {
  const enc = new TextEncoder(), parts = [], dir = []; let off = 0;
  for (const [name, text] of files) {
    const nb = enc.encode(name), db = enc.encode(text), crc = crc32(db), h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint32(14, crc, true); h.setUint32(18, db.length, true); h.setUint32(22, db.length, true); h.setUint16(26, nb.length, true);
    parts.push(new Uint8Array(h.buffer), nb, db);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint32(16, crc, true); c.setUint32(20, db.length, true); c.setUint32(24, db.length, true); c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
    dir.push(new Uint8Array(c.buffer), nb); off += 30 + nb.length + db.length;
  }
  const size = dir.reduce((a, x) => a + x.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...dir, new Uint8Array(e.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
export function xlsx(judul, rows) {
  const x = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const col = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const data = rows.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => `<c r="${col(ci)}${ri + 1}" t="inlineStr"${ri === 0 ? ' s="1"' : ''}><is><t xml:space="preserve">${x(v)}</t></is></c>`).join('')}</row>`).join('');
  const w = (rows[0] || []).map((_, i) => Math.min(60, Math.max(8, ...rows.map(r => String(r[i] ?? '').length + 2))));
  return zip([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${x(String(judul).slice(0, 31).replace(/[\\/?*[\]:]/g, ' '))}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDCE9F9"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf numFmtId="49"/><xf numFmtId="49" fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs></styleSheet>'],
    ['xl/worksheets/sheet1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${w.map((v, i) => `<col min="${i + 1}" max="${i + 1}" width="${v}" customWidth="1"/>`).join('')}</cols><sheetData>${data}</sheetData>${rows.length ? `<autoFilter ref="A1:${col((rows[0] || []).length - 1)}${rows.length}"/>` : ''}</worksheet>`]
  ]);
}
export function unduh(blob, nama) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
export function barisPeserta(links, nik) {
  const rows = [['No', 'Nama Peserta', ...(nik ? ['NIK'] : []), 'Kegiatan (jenis alat / program)', 'Tempat Lahir', 'Tanggal Lahir', 'No. HP', 'Perusahaan', 'Alamat Perusahaan', 'Ijazah', 'Marketing', 'Time of Payment', 'Status', 'Kekurangan']]; let no = 0;
  links.forEach(l => pesertaList(l).forEach(p => { const kb = kurangBerkas(p, l.jadwal).map(k => labelBerkas(k, p)), kd = kurangData(p, l.jadwal); rows.push([++no, p.nama || '', ...(nik ? [p.nik || ''] : []), judulKelas(p, l.jadwal) || judulJadwal(l.jadwal || {}), p.tempat || '', p.tgl || '', p.hp || '', p.pt || l.pt || '', p.alamat || '', p.ijazah === 'kopi' ? 'Fotokopi legalisir' : 'Asli', l.mkNama || '', topTxt(l), kd.length || kb.length ? 'Belum lengkap' : 'Lengkap', kd.concat(kb).join(', ')]); }));
  return rows;
}

/* ---------- formulir peserta (langkah 1) & berkas (langkah 2), dipakai client dan marketing ---------- */
export const besar = v => String(v || '').toUpperCase();
export function formHtml(p, o) {
  const n = String(p.nik || '').length, ruas = [0, 1, 2, 3].map(g => `<div class="ruas">${[0, 1, 2, 3].map(r => `<i${g * 4 + r < n ? ' class="on"' : ''}></i>`).join('')}</div>`).join('');
  const kd = kurangData(p, o.jadwal), salahTgl = String(p.tgl || '').length === 10 && !tglOk(p.tgl), pk = pilihanKelas(o.jadwal);
  const opt = (v, l, on) => `<option value="${esc(v)}"${on ? ' selected' : ''}>${esc(l)}</option>`;
  const kelasBox = !pk ? '' : pk.mode === 'alat'
    ? `<div class="g2"><div class="fl"><label for="f-alat" class="lb">Jenis alat</label><select id="f-alat" data-f="alat" class="in">${opt('', '— Pilih alat —', !p.alat)}${ALAT_GRUP.map(([g, xs]) => `<optgroup label="${esc(g)}">${xs.map(([n]) => opt(n, n, p.alat === n)).join('')}</optgroup>`).join('')}</select></div>
      <div class="fl"><label for="f-kls" class="lb">Kelas</label>${ALAT_KLS[p.alat] ? `<select id="f-kls" data-f="kls" class="in">${opt('', '— Pilih kelas —', !p.kls)}${ALAT_KLS[p.alat].map(k => opt(k, 'Kelas ' + k, p.kls === k)).join('')}</select>` : `<input id="f-kls" class="in" value="${p.alat ? 'Non Kelas' : ''}" readonly aria-readonly="true" placeholder="Pilih alat dulu">`}</div></div>`
    : `<div class="fl"><label for="f-kelas" class="lb">Program</label><select id="f-kelas" data-f="kelas" class="in">${opt('', '— Pilih program —', !p.kelas)}${pk.grup ? pk.grup.map(([g, xs]) => `<optgroup label="${esc(g)}">${xs.map(n => opt(n, n, p.kelas === n)).join('')}</optgroup>`).join('') : pk.list.map(n => opt(n, n, p.kelas === n)).join('')}</select></div>`;
  return `<div class="nikbox"><label for="f-nik" class="lb">NIK</label>
    <input id="f-nik" data-f="nik" type="text" inputmode="numeric" autocomplete="off" aria-describedby="nik-ket" placeholder="16 ANGKA SESUAI KTP" value="${esc(p.nik)}" class="nik${n === 16 ? ' ok' : ''}">
    <div class="ruasan" aria-hidden="true">${ruas}</div>
    <span id="nik-ket" aria-live="polite" class="ket${n === 16 ? ' ok' : ''}">${n === 16 ? 'NIK sudah 16 angka' : `${n} dari 16 angka, kurang ${16 - n}`}</span>${o.nikDobel ? `<span class="err" role="alert">${esc(o.nikDobel)}</span>` : ''}</div>
  <div class="fbody">${kelasBox}
    <div class="fl"><label for="f-nama" class="lb">Nama peserta</label><input id="f-nama" data-f="nama" class="in up" autocapitalize="characters" autocomplete="off" placeholder="SESUAI KTP" value="${esc(p.nama)}"></div>
    <div class="g2"><div class="fl"><label for="f-tempat" class="lb">Tempat lahir</label><input id="f-tempat" data-f="tempat" class="in up" autocapitalize="characters" autocomplete="off" placeholder="KOTA" value="${esc(p.tempat)}"></div>
      <div class="fl"><label for="f-tgl" class="lb">Tanggal lahir</label><input id="f-tgl" data-f="tgl" class="in${salahTgl ? ' bad' : ''}" inputmode="numeric" autocomplete="off" placeholder="HH/BB/TTTT" value="${esc(p.tgl)}"></div></div>
    ${salahTgl ? '<span class="err" role="alert">Tanggal lahir tidak valid. Tulis hari/bulan/tahun, contoh 17/08/1990.</span>' : ''}
    <div class="fl"><label for="f-hp" class="lb">No. HP / WhatsApp peserta</label><input id="f-hp" data-f="hp" class="in${String(p.hp || '').length >= 10 && !hpOk(p.hp) ? ' bad' : ''}" type="tel" inputmode="tel" autocomplete="off" placeholder="08xxxxxxxxxx" value="${esc(p.hp)}">${String(p.hp || '').length >= 10 && !hpOk(p.hp) ? '<span class="err" role="alert">Nomor HP tidak valid. Contoh: 081234567890.</span>' : ''}</div>
    <div class="fl"><label for="f-pt" class="lb">Nama perusahaan</label>${o.ptKunci ? `<input id="f-pt" class="in" value="${esc(p.pt)}" readonly aria-readonly="true">` : `<input id="f-pt" data-f="pt" class="in up" autocapitalize="characters" autocomplete="off" placeholder="NAMA PERUSAHAAN" value="${esc(p.pt)}">`}</div>
    <div class="fl"><label for="f-alamat" class="lb">Alamat perusahaan</label><textarea id="f-alamat" data-f="alamat" class="in up" rows="3" autocapitalize="characters" placeholder="JALAN, NOMOR, KOTA">${esc(p.alamat)}</textarea>${o.alamatKet ? `<span class="hint">${esc(o.alamatKet)}</span>` : ''}</div>
  </div>
  <div class="foot"><span class="muted c" aria-live="polite">${kd.length ? 'Lengkapi ' + kd.slice(0, 2).join(' dan ') + (kd.length > 2 ? ` dan ${kd.length - 2} isian lain` : '') : ''}</span>
    <button type="button" class="btn pri" data-a="lanjut"${kd.length || o.nikDobel ? ' disabled' : ''}>Lanjut unggah berkas</button>${o.hapus ? '<button type="button" class="btn link bad" data-a="hapusP">Hapus peserta ini</button>' : ''}</div>`;
}
/** pasang pengetikan formulir: huruf besar, NIK hanya angka, tanggal otomatis bergaris miring. onChange(p) dipanggil tiap isian berubah. */
export function ikatForm(root, p, onChange) {
  root.addEventListener('input', e => {
    const el = e.target, f = el.dataset && el.dataset.f; if (!f) return;
    if (f === 'nik') { const a = el.value.replace(/\D/g, '').slice(0, 16); el.value = a; p.nik = a; }
    else if (f === 'tgl') { const d = el.value.replace(/\D/g, '').slice(0, 8), v = [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/'); el.value = v; p.tgl = v; }
    else { const pos = el.selectionStart, v = el.value.toUpperCase(); if (v !== el.value) { el.value = v; try { el.setSelectionRange(pos, pos); } catch (er) { } } p[f] = v; }
    onChange(p, f);
  });
}
/* Unggah berkas bersamaan (2026-12-25): o.sibuk boleh berupa peta {jenis: 1} -> hanya baris berkas yang sedang diunggah yang dikunci.
   Fotokopi ijazah + SPTJM digabung jadi 1 PDF, jadi unggahan keduanya untuk peserta yang sama diantrekan (antreBerkas) agar tidak saling menimpa. */
export const sibukAda = s => !!s && (typeof s === 'object' ? Object.keys(s).length > 0 : true);
const ANTRE = {};
export function antreBerkas(kunci, fn) { const p = (ANTRE[kunci] || Promise.resolve()).catch(() => { }).then(fn); ANTRE[kunci] = p.finally(() => { if (ANTRE[kunci] === p) delete ANTRE[kunci]; }); return p; }
export function berkasHtml(p, j, o) {
  const s = syaratOn(j), b = p.berkas || {}, w = wajib(p, j), n = w.filter(k => b[k] && b[k].id).length, kopi = p.ijazah === 'kopi';
  const baris = k => { const lb = k === 'ijazah' && kopi ? BERKAS.ijazahKopi : BERKAS[k], ada = b[k] && b[k].id, sib = o.sibuk && typeof o.sibuk === 'object' ? !!o.sibuk[k] : o.sibuk === k, kunci = o.sibuk && typeof o.sibuk === 'object' ? sib : !!o.sibuk;
    return `<div class="bk${ada ? ' ada' : ''}"><div class="bk-t"><b>${esc(lb[0])} <small class="fmt">${FORMAT_TXT[FORMAT[k] || 'any']}</small></b><span class="${ada ? 'okc' : 'muted'}">${sib ? 'Menyiapkan & mengunggah…' : ada ? esc(b[k].name || 'Terunggah') + (b[k].gabung ? ' (ijazah & SPTJM digabung jadi 1 PDF)' : '') : esc(lb[1])}</span></div>
      <label class="btn ${ada ? 'sec' : 'dark'} sm${kunci ? ' dis' : ''}">${ada ? 'Ganti' : 'Unggah'}<input type="file" accept="${FORMAT[k] === 'img' ? 'image/jpeg,image/png' : FORMAT[k] === 'pdf' ? 'application/pdf,image/*' : 'application/pdf,image/jpeg,image/png'}" data-up="${k}" aria-label="${ada ? 'Ganti' : 'Unggah'} ${esc(lb[0])}"${kunci ? ' disabled' : ''}></label>${ada && o.lihat ? `<button type="button" class="btn sec sm" data-a="lihat" data-id="${esc(b[k].id)}" aria-label="Lihat ${esc(lb[0])}">Lihat</button>` : ''}</div>`; };
  const tpl = (k, t) => FORMAT_DOK[k] ? `<a class="unduh" href="${esc(FORMAT_DOK[k])}" download>${t}</a>` : '';
  let h = `<p class="muted">Berkas dikecilkan otomatis di bawah 2 MB. Berkas PDF boleh dipotret: foto otomatis dijadikan PDF. Fotokopi ijazah dan SPTJM digabung otomatis jadi 1 PDF.</p><div class="bklist">`;
  if (s.ktp) h += baris('ktp');
  if (s.foto) h += baris('foto');
  if (s.ijazah) h += `<fieldset class="ij"><legend>Ijazah</legend>
    <label class="pil${!kopi ? ' on' : ''}"><input type="radio" name="ij" value="asli" data-ij${!kopi ? ' checked' : ''}><span><b>Ijazah asli, berwarna</b><small>Scan atau foto dari ijazah asli. Fotokopi tidak diterima.</small></span></label>
    <label class="pil${kopi ? ' on' : ''}"><input type="radio" name="ij" value="kopi" data-ij${kopi ? ' checked' : ''}><span><b>Hanya punya fotokopi</b><small>Wajib dilegalisir dan berwarna, serta melampirkan surat pernyataan tanggung jawab mutlak.</small></span></label></fieldset>${baris('ijazah')}${kopi ? baris('surat') + tpl('surat', 'Unduh format SPTJM (Word)') : ''}`;
  if (s.sk) h += baris('sk');
  if (s.pakta) h += baris('pakta') + tpl('pakta', 'Unduh format pakta integritas (Word)');
  if (w.includes('sehat') || w.includes('cv')) h += `<p class="muted" style="margin-top:4px"><b>Persyaratan tambahan kegiatan ini</b> (PDF).</p>` + (w.includes('sehat') ? baris('sehat') : '') + (w.includes('cv') ? baris('cv') : '');
  h += `</div>${o.err ? `<div class="err box" role="alert">${esc(o.err)}</div>` : ''}`;
  return { html: h, n, total: w.length };
}

/* ===== Daftar Peserta Terdaftar (PDF) – sesudah Running (2026-12-25, contoh dari Adrian) =====
   Kop LPMI (img/kop-head.png, kop-foot.png), judul "DAFTAR NAMA PESERTA <kegiatan per alat/program>", tanggal, tabel NO/NAMA/INSTANSI/KETERANGAN (TERDAFTAR),
   peserta urut A-Z per kelompok kegiatan, lalu halaman "E. PENUTUP" + QR Direktur Utama (sama dengan lembar Daftar Nama Peserta di Daftar Hadir). Tanpa NIK. */
function muatPlugin(n) { // pustaka tambahan yang tidak punya nama global sendiri (plugin jsPDF)
  return MUAT[n] || (MUAT[n] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = VENDOR(n); s.onload = () => res(); s.onerror = () => { delete MUAT[n]; s.remove(); rej(new Error('Pustaka PDF gagal dimuat. Periksa sinyal lalu coba lagi.')); }; document.head.appendChild(s); }));
}
const ASET = n => new URL('img/' + n, import.meta.url).href;
async function gambarUrl(n) { const r = await fetch(ASET(n), { cache: 'force-cache' }); if (!r.ok) throw new Error('Gambar kop tidak bisa dimuat'); const b = new Uint8Array(await r.arrayBuffer()); return keUrl(b, 'image/png'); }
export function kelompokTerdaftar(j, links) {
  const g = new Map();
  (links || []).forEach(l => pesertaList(l).forEach(p => { const jj = l.jadwal || j, t = jj.jenis, jud = String((t === 'angkat' || (PROG_BID[t] && t !== 'damkar') ? judulKelas(p, jj) : '') || judulJadwal(jj)).toUpperCase(); if (!g.has(jud)) g.set(jud, []); g.get(jud).push({ nama: String(p.nama || '').trim().toUpperCase(), pt: String(p.pt || l.pt || '').trim().toUpperCase() }); }));
  return [...g.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([judul, ps]) => ({ judul, ps: ps.filter(x => x.nama).sort((a, b) => a.nama.localeCompare(b.nama) || a.pt.localeCompare(b.pt)) })).filter(x => x.ps.length);
}
export async function pdfTerdaftar(j, links) {
  const grup = kelompokTerdaftar(j, links); if (!grup.length) throw new Error('Belum ada peserta.');
  await muatJs('jspdf.umd.min.js', 'jspdf'); if (typeof window.jspdf.jsPDF.API.autoTable !== 'function') { await muatPlugin('jspdf.plugin.autotable.min.js'); }
  const [kh, kf, qr] = await Promise.all([gambarUrl('kop-head.png'), gambarUrl('kop-foot.png'), gambarUrl('qr-direktur.png')]);
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), W = 210, H = 297, HH = W * 172 / 996, FH = W * 84 / 996;
  const kop = () => { doc.addImage(kh, 'PNG', 0, 0, W, HH); doc.addImage(kf, 'PNG', 0, H - FH, W, FH); };
  const tgl = rentang(j.mulai, j.selesai).toUpperCase().replace(/\s*\u2013\s*/g, ' \u2013 ');
  grup.forEach((g, gi) => {
    if (gi) doc.addPage(); kop();
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12.5);
    const t = doc.splitTextToSize('DAFTAR NAMA PESERTA ' + g.judul, 160); let y = HH + 12;
    t.forEach(s => { doc.text(s, W / 2, y, { align: 'center' }); y += 6; }); y += 1; doc.text(tgl, W / 2, y, { align: 'center' }); y += 5;
    doc.autoTable({
      startY: y, margin: { left: 10, right: 10, top: HH + 8, bottom: FH + 6 }, theme: 'grid',
      head: [['NO', 'NAMA', 'INSTANSI', 'KETERANGAN']], body: g.ps.map((p, i) => [String(i + 1), p.nama, p.pt, 'TERDAFTAR']),
      styles: { font: 'helvetica', fontSize: 9, textColor: [0, 0, 0], lineColor: [0, 0, 0], lineWidth: 0.2, cellPadding: { top: 1.1, bottom: 1.1, left: 1.8, right: 1.8 }, valign: 'middle' },
      headStyles: { fillColor: [255, 255, 0], textColor: [0, 32, 96], fontStyle: 'bold', halign: 'center' },
      columnStyles: { 0: { cellWidth: 10, halign: 'center' }, 1: { cellWidth: 64 }, 2: { cellWidth: 89, halign: 'center' }, 3: { cellWidth: 27, halign: 'center' } },
      didDrawPage: () => kop()
    });
  });
  doc.addPage(); kop();
  let y = HH + 12; doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5);
  doc.text('E.   PENUTUP', 16, y); doc.text('Demikian Laporan ini kami sampaikan dengan data yang sebenar benarnya', 22, y + 5);
  const cx = 148; y += 16; doc.text('HORMAT KAMI,', cx, y, { align: 'center' }); doc.text('LINTAS PENGEMBANGAN MANAJEMEN INDONESIA', cx, y + 5, { align: 'center' });
  doc.addImage(qr, 'PNG', cx - 13, y + 6.5, 26, 26); doc.setFont('helvetica', 'bold'); const nm = 'CHRISTIEN CHANDRA PANCA', w = doc.getTextWidth(nm);
  doc.text(nm, cx, y + 37, { align: 'center' }); doc.setLineWidth(0.3); doc.line(cx - w / 2, y + 38, cx + w / 2, y + 38);
  doc.setFont('helvetica', 'normal'); doc.text('DIREKTUR UTAMA', cx, y + 42.5, { align: 'center' });
  const n = grup.reduce((a, g) => a + g.ps.length, 0);
  return { blob: doc.output('blob'), nama: `Daftar Peserta Terdaftar ${grup.length === 1 ? grup[0].judul : judulJadwal(j)} ${rentang(j.mulai, j.selesai)}.pdf`.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' '), n };
}
