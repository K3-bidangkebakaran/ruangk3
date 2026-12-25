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
export const DATA_WAJIB = [['nik', 'NIK'], ['nama', 'nama peserta'], ['tempat', 'tempat lahir'], ['tgl', 'tanggal lahir'], ['pt', 'nama perusahaan'], ['alamat', 'alamat perusahaan']];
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
  const out = DATA_WAJIB.filter(([k]) => k === 'nik' ? !nikOk(p.nik) : k === 'tgl' ? !tglOk(p.tgl) : !String(p[k] || '').trim()).map(x => x[1]);
  const pk = pilihanKelas(j);
  if (pk && pk.mode === 'alat' && (!p.alat || (ALAT_KLS[p.alat] && !(ALAT_KLS[p.alat] || []).includes(p.kls)))) out.unshift(p.alat ? 'kelas alat' : 'jenis alat');
  if (pk && pk.mode === 'prog' && !p.kelas) out.unshift('program');
  return out;
}
/** isi satu kolom formulir peserta (NIK angka saja, tanggal HH/BB/TTTT, alat/kelas/program apa adanya, lainnya huruf besar) */
export function isiKolom(p, f, v) {
  if (f === 'nik') p.nik = String(v).replace(/\D/g, '').slice(0, 16);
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
export const MAX_BERKAS = 5 * 1024 * 1024;
const bacaUrl = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('Berkas tidak bisa dibaca')); r.readAsDataURL(f); });
/** Foto besar dikecilkan (sisi terpanjang 2000 px, JPEG 0,85) agar unggah ringan di sinyal lemah; PDF apa adanya. */
/** JPEG (dataUrl) -> PDF satu halaman A4 (tanpa pustaka) */
function jpegKePdf(jpegUrl, w, h) {
  const b64 = jpegUrl.split(',')[1], bin = atob(b64), img = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) img[i] = bin.charCodeAt(i);
  const PW = 595.28, PH = 841.89, M = 24, sc = Math.min((PW - 2 * M) / w, (PH - 2 * M) / h), dw = w * sc, dh = h * sc, x = (PW - dw) / 2, y = (PH - dh) / 2;
  const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
  const add = d => { const u = typeof d === 'string' ? enc.encode(d) : d; parts.push(u); len += u.length; };
  const isi = `q ${dw.toFixed(2)} 0 0 ${dh.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm /Im0 Do Q`;
  add('%PDF-1.4\n');
  const obj = (n, body) => { offs[n] = len; add(`${n} 0 obj\n`); body(); add('\nendobj\n'); };
  obj(1, () => add('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => add('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'));
  obj(3, () => add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`));
  obj(4, () => { add(`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>\nstream\n`); add(img); add('\nendstream'); });
  obj(5, () => add(`<< /Length ${isi.length} >>\nstream\n${isi}\nendstream`));
  const xref = len; add(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map(n => String(offs[n]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  const all = new Uint8Array(len); let o = 0; parts.forEach(u => { all.set(u, o); o += u.length; });
  let s = ''; for (let i = 0; i < all.length; i += 0x8000) s += String.fromCharCode.apply(null, all.subarray(i, i + 0x8000));
  return 'data:application/pdf;base64,' + btoa(s);
}
export async function siapkanBerkas(file, jenis) {
  const fmt = FORMAT[jenis] || 'any', pdf0 = file && (/pdf/i.test(file.type) || /\.pdf$/i.test(file.name));
  if (file && fmt === 'img' && (pdf0 || !/^image\/(jpe?g|png)$/i.test(file.type))) throw new Error((BERKAS[jenis] || ['Berkas'])[0] + ' harus foto JPG/PNG.');
  if (file && fmt === 'pdf' && !pdf0) { // foto dari HP -> PDF
    if (!/^image\//.test(file.type)) throw new Error((BERKAS[jenis] || ['Berkas'])[0] + ' harus PDF.');
    const url = await bacaUrl(file), im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Foto tidak bisa dibuka')); i.src = url; });
    const sc = Math.min(1, 2000 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    const out = jpegKePdf(c.toDataURL('image/jpeg', 0.85), c.width, c.height);
    if (out.length * 0.75 > MAX_BERKAS) throw new Error('Berkas terlalu besar (maks. 5 MB)');
    return { data: out, name: file.name.replace(/\.[^.]+$/, '') + '.pdf' };
  }
  return siapkanAsli(file);
}
async function siapkanAsli(file) {
  if (!file) throw new Error('Pilih berkas dulu');
  const pdf = /pdf/i.test(file.type) || /\.pdf$/i.test(file.name);
  if (!pdf && !/^image\//.test(file.type)) throw new Error('Hanya foto (JPG/PNG) atau PDF');
  if (pdf) { if (file.size > MAX_BERKAS) throw new Error('PDF terlalu besar (maks. 5 MB). Kecilkan dulu atau foto ulang.'); return { data: await bacaUrl(file), name: file.name }; }
  const url = await bacaUrl(file);
  if (file.size <= 900 * 1024 && /jpe?g|png/i.test(file.type)) return { data: url, name: file.name };
  const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Foto tidak bisa dibuka')); i.src = url; });
  const sc = Math.min(1, 2000 / Math.max(im.width, im.height)), c = document.createElement('canvas');
  c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
  const out = c.toDataURL('image/jpeg', 0.85);
  if (out.length * 0.75 > MAX_BERKAS) throw new Error('Foto terlalu besar (maks. 5 MB)');
  return { data: out, name: file.name.replace(/\.[^.]+$/, '') + '.jpg' };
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
  const rows = [['No', 'Nama Peserta', ...(nik ? ['NIK'] : []), 'Kegiatan (jenis alat / program)', 'Tempat Lahir', 'Tanggal Lahir', 'Perusahaan', 'Alamat Perusahaan', 'Ijazah', 'Marketing', 'Status', 'Kekurangan']]; let no = 0;
  links.forEach(l => pesertaList(l).forEach(p => { const kb = kurangBerkas(p, l.jadwal).map(k => labelBerkas(k, p)), kd = kurangData(p, l.jadwal); rows.push([++no, p.nama || '', ...(nik ? [p.nik || ''] : []), judulKelas(p, l.jadwal) || judulJadwal(l.jadwal || {}), p.tempat || '', p.tgl || '', p.pt || l.pt || '', p.alamat || '', p.ijazah === 'kopi' ? 'Fotokopi legalisir' : 'Asli', l.mkNama || '', kd.length || kb.length ? 'Belum lengkap' : 'Lengkap', kd.concat(kb).join(', ')]); }));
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
export function berkasHtml(p, j, o) {
  const s = syaratOn(j), b = p.berkas || {}, w = wajib(p, j), n = w.filter(k => b[k] && b[k].id).length, kopi = p.ijazah === 'kopi';
  const baris = k => { const lb = k === 'ijazah' && kopi ? BERKAS.ijazahKopi : BERKAS[k], ada = b[k] && b[k].id, sib = o.sibuk === k;
    return `<div class="bk${ada ? ' ada' : ''}"><div class="bk-t"><b>${esc(lb[0])} <small class="fmt">${FORMAT_TXT[FORMAT[k] || 'any']}</small></b><span class="${ada ? 'okc' : 'muted'}">${sib ? 'Mengunggah…' : ada ? esc(b[k].name || 'Terunggah') : esc(lb[1])}</span></div>
      <label class="btn ${ada ? 'sec' : 'dark'} sm${sib || o.sibuk ? ' dis' : ''}">${ada ? 'Ganti' : 'Unggah'}<input type="file" accept="${FORMAT[k] === 'img' ? 'image/jpeg,image/png' : FORMAT[k] === 'pdf' ? 'application/pdf,image/*' : 'application/pdf,image/jpeg,image/png'}" data-up="${k}" aria-label="${ada ? 'Ganti' : 'Unggah'} ${esc(lb[0])}"${o.sibuk ? ' disabled' : ''}></label>${ada && o.lihat ? `<button type="button" class="btn sec sm" data-a="lihat" data-id="${esc(b[k].id)}" aria-label="Lihat ${esc(lb[0])}">Lihat</button>` : ''}</div>`; };
  const tpl = (k, t) => FORMAT_DOK[k] ? `<a class="unduh" href="${esc(FORMAT_DOK[k])}" download>${t}</a>` : '';
  let h = `<p class="muted">Maksimal 5 MB per berkas. Berkas PDF boleh dipotret: foto otomatis dijadikan PDF.</p><div class="bklist">`;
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
