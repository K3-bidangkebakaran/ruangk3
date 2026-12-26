/* Surat Keterangan Lulus (SKL) & Sertifikat Sementara (STF) – pembuat PDF bersama (menu web surat/ + aplikasi marketing).
   Data per peserta dari node Firebase dh_surat/{kid}/{pid} (diterbitkan otomatis oleh aplikasi Daftar Hadir, modul Surat):
     { n: nama, i: instansi, k: nama kegiatan/program, m0, m1: tanggal mulai/selesai (YYYY-MM-DD), kt: kota, tt: tanggal terbit, me: metode,
       pj: 'jabar' | '' , skl: {no, n}, stf: {no, n}, t, u, mkp, cabut }
   Latar = halaman contoh dari Adrian tanpa teks (surat/img/*-bg.jpg), teks ditulis ulang di posisi yang sama (satuan pt, A4 595 x 842).
   Pustaka jsPDF diambil dari marketing/vendor (dimuat saat tombol unduh ditekan). */
const URLX = n => new URL(n, import.meta.url).href;
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const tgl = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? { y: +m[1], m: +m[2], d: +m[3] } : null; };
export const KOTA = 'Depok'; // kota surat selalu Depok (kantor pusat), keputusan Adrian 2026-12-26
export const KODE = { skl: 'S-KL', stf: 'STF' };
export const JUDUL = { skl: 'Surat Keterangan Lulus', stf: 'Sertifikat Sementara' };
/** nomor surat: 0001/S-KL/LPMI/I/2026 (bulan & tahun = tanggal terbit = hari terakhir kegiatan) */
export function nomor(jenis, n, iso) { const t = tgl(iso) || { y: new Date().getFullYear(), m: new Date().getMonth() + 1 }; return `${String(n).padStart(4, '0')}/${KODE[jenis]}/LPMI/${ROMAWI[t.m - 1]}/${t.y}`; }
/** "7 - 13 NOVEMBER 2026", "27 APRIL – 13 MEI 2026", "29 DESEMBER 2026 – 2 JANUARI 2027" */
export function rentang(a, b, pisah = ' – ') {
  const x = tgl(a), y = tgl(b) || x; if (!x) return '';
  const B = t => BULAN[t.m - 1].toUpperCase();
  if (x.y === y.y && x.m === y.m) return x.d === y.d ? `${x.d} ${B(x)} ${x.y}` : `${x.d}${pisah}${y.d} ${B(x)} ${x.y}`;
  if (x.y === y.y) return `${x.d} ${B(x)}${pisah}${y.d} ${B(y)} ${y.y}`;
  return `${x.d} ${B(x)} ${x.y}${pisah}${y.d} ${B(y)} ${y.y}`;
}
export const tglPanjang = iso => { const t = tgl(iso); return t ? `${String(t.d).padStart(2, '0')} ${BULAN[t.m - 1]} ${t.y}` : ''; };
const bersih = s => String(s || '').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
export const namaBerkas = (r, jenis) => bersih(`${JUDUL[jenis]} - ${r.n}`).slice(0, 120) + '.pdf';

const MUAT = {};
function muatJs(src, glob) {
  if (window[glob]) return Promise.resolve(window[glob]);
  return MUAT[src] || (MUAT[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = () => window[glob] ? res(window[glob]) : rej(new Error('Pustaka PDF tidak bisa dipakai')); s.onerror = () => { delete MUAT[src]; s.remove(); rej(new Error('Pustaka PDF gagal dimuat. Periksa sinyal lalu coba lagi.')); }; document.head.appendChild(s); }));
}
async function ambil(n, tipe) {
  return MUAT[n] || (MUAT[n] = (async () => {
    const r = await fetch(URLX(n), { cache: 'force-cache' }); if (!r.ok) { delete MUAT[n]; throw new Error('Berkas surat tidak bisa dimuat. Periksa sinyal lalu coba lagi.'); }
    const b = new Uint8Array(await r.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return tipe ? `data:${tipe};base64,` + btoa(s) : btoa(s);
  })().catch(e => { delete MUAT[n]; throw e; }));
}
const FONT = { chau: ['Chau', 'normal'], 'roboto-r': ['Roboto', 'normal'], 'roboto-b': ['Roboto', 'bold'], 'roboto-i': ['Roboto', 'italic'], 'roboto-bi': ['Roboto', 'bolditalic'], 'carlito-r': ['Carlito', 'normal'], 'carlito-b': ['Carlito', 'bold'] };
async function siapkan(jenis) {
  await muatJs(URLX('../marketing/vendor/jspdf.umd.min.js'), 'jspdf');
  const fonts = jenis === 'skl' ? ['carlito-r', 'carlito-b'] : ['chau', 'roboto-r', 'roboto-b', 'roboto-i', 'roboto-bi'];
  const [bg, qr, ...ff] = await Promise.all([ambil(`img/${jenis}-bg.jpg`, 'image/jpeg'), jenis === 'skl' ? ambil('img/skl-qr.png', 'image/png') : null, ...fonts.map(f => ambil(`font/${f}.ttf`))]);
  return { bg, qr, ff: fonts.map((f, i) => [f, ff[i]]) };
}
function pasangFont(doc, ff) { ff.forEach(([f, b64]) => { const [fam, st] = FONT[f]; doc.addFileToVFS(f + '.ttf', b64); doc.addFont(f + '.ttf', fam, st); }); }

/* ---------- SKL: surat Word berkop, tabel 5 kolom ---------- */
function halSkl(doc, A, r) {
  const W = 595.28, L = 56.7, R = 538.6, f = (st, sz) => { doc.setFont('Carlito', st); doc.setFontSize(sz); };
  doc.addImage(A.bg, 'JPEG', 0, 0, W, 841.89, 'skl-bg', 'FAST');
  doc.setTextColor(0, 0, 0); f('normal', 12);
  const T = (s, x, y, o) => doc.text(String(s), x, y, { baseline: 'top', ...(o || {}) });
  T('Nomor', L, 100.7); T(':  ' + ((r.skl && r.skl.no) || ''), 120.5, 100.7); T(`${KOTA}, ${tglPanjang(r.tt || r.m1)}`, 529.2, 100.7, { align: 'right' });
  T('Lampiran', L, 117.5); T(':  1 Lembar', 120.5, 117.5);
  T('Perihal', L, 134.3); T(':  Surat Keterangan Pelatihan', 120.5, 134.3);
  T('Kepada Yth.', L, 158.2); f('bold', 12); T('Pimpinan Perusahaan', L, 175.1); f('normal', 12); T('Di Tempat', L, 191.9);
  T('Dengan Hormat,', L, 215.8); T('Bersama ini kami PT Lintas Pengembangan Manajemen Indonesia menginformasikan bahwa :', L, 232.6);
  // tabel
  const X = [22, 113.5, 227, 368.5, 482, 580], kepala = ['NAMA KEGIATAN', 'TANGGAL PEMBINAAN', 'NAMA PESERTA', 'NAMA PERUSAHAAN', 'KETERANGAN'];
  const isi = [String(r.k || '').toUpperCase(), rentang(r.m0, r.m1), String(r.n || '').toUpperCase(), String(r.i || '').toUpperCase() || '-', 'LULUS'];
  const OR = [237, 125, 49], MD = [247, 202, 172], y0 = 264, hH = 16.5;
  f('bold', 10); const baris = isi.map((s, i) => doc.splitTextToSize(s, X[i + 1] - X[i] - 8)), lh = 11.5, hD = Math.max(15.5, Math.max(...baris.map(b => b.length)) * lh + 4.5);
  doc.setDrawColor(0); doc.setLineWidth(0.5);
  kepala.forEach((h, i) => { doc.setFillColor(...OR); doc.rect(X[i], y0, X[i + 1] - X[i], hH, 'FD'); });
  isi.forEach((h, i) => { doc.setFillColor(...(i ? MD : OR)); doc.rect(X[i], y0 + hH, X[i + 1] - X[i], hD, 'FD'); });
  f('bold', 11); kepala.forEach((h, i) => T(h, (X[i] + X[i + 1]) / 2, y0 + 3.6, { align: 'center' }));
  f('bold', 10); baris.forEach((b, i) => { const ty = y0 + hH + (hD - b.length * lh) / 2 + 1.2; b.forEach((s, j) => T(s, (X[i] + X[i + 1]) / 2, ty + j * lh, { align: 'center' })); });
  let y = y0 + hH + hD + 26;
  const par = (bagian) => { // paragraf rata kanan-kiri; bagian = [[teks, tebal], ...]
    const kata = []; bagian.forEach(([t, b]) => String(t).split(/\s+/).filter(Boolean).forEach(w => kata.push([w, b])));
    const lebar = ([w, b]) => { f(b ? 'bold' : 'normal', 12); return doc.getTextWidth(w); }, sp = (() => { f('normal', 12); return doc.getTextWidth(' '); })(), maks = R + 9.6 - L;
    let ln = [], w = 0; const tulis = akhir => {
      const tot = ln.reduce((a, k) => a + lebar(k), 0), gap = !akhir && ln.length > 1 ? (maks - tot) / (ln.length - 1) : sp; let x = L;
      ln.forEach(k => { f(k[1] ? 'bold' : 'normal', 12); T(k[0], x, y); x += lebar(k) + gap; }); y += 16.8; ln = []; w = 0;
    };
    kata.forEach(k => { const lk = lebar(k); if (ln.length && w + sp + lk > maks) tulis(false); w += (ln.length ? sp : 0) + lk; ln.push(k); });
    if (ln.length) tulis(true); y += 8.3;
  };
  par([['Bahwa atas nama tersebut benar sedang melakukan proses pembuatan Sertifikat & Sio diperusahaan kami, dan hingga saat ini masih dalam proses di Kementrian Ketenagakerjaan RI.']]);
  par([['Dengan ini kami sampaikan, agar Surat Keterangan ini dapat digunakan sebagaimana mestinya sampai'], ['Terbitnya Sertifikat dari Kemnaker RI', 1], ['. Atas perhatian dan kerjasamanya kami ucapkan terima kasih.']]);
  y += 12; f('normal', 11); T('Hormat Kami,', 460.7, y, { align: 'right' }); f('bold', 11); T('PT. Lintas Pengembangan Manajemen Indonesia', 540.6, y + 15.4, { align: 'right' });
  if (A.qr) doc.addImage(A.qr, 'PNG', 386.6, y + 32.4, 84, 84, 'skl-qr', 'FAST');
}

/* ---------- Sertifikat Sementara: desain Canva, teks rata tengah ---------- */
function halStf(doc, A, r) {
  const W = 595.28, C = W / 2;
  doc.addImage(A.bg, 'JPEG', 0, 0, W, 841.89, 'stf-bg', 'FAST');
  doc.setTextColor(0, 0, 0);
  const f = (fam, st, sz) => { doc.setFont(fam, st); doc.setFontSize(sz); }, T = (s, y, o) => doc.text(String(s), C, y, { baseline: 'top', align: 'center', ...(o || {}) });
  const pas = (s, fam, st, sz, maks, min) => { let z = sz; f(fam, st, z); while (z > min && doc.getTextWidth(s) > maks) { z -= 0.5; f(fam, st, z); } return z; };
  const blok = (s, fam, st, sz, y, maks, lh) => { f(fam, st, sz); const b = doc.splitTextToSize(String(s), maks).slice(0, 3); b.forEach((t, i) => T(t, y + i * lh)); return (b.length - 1) * lh; };
  f('Roboto', 'bold', 12); T((r.stf && r.stf.no) || '', 266.4);
  f('Roboto', 'normal', 12); T('Diberikan Kepada :', 280.9); f('Roboto', 'italic', 9); T('This is to certify that :', 292.9);
  const nm = String(r.n || '').toUpperCase(), z = pas(nm, 'Chau', 'normal', 34.6, 500, 20); T(nm, 314 + (34.6 - z) * 0.45);
  f('Roboto', 'normal', 12); T('Atas Nama Instansi :', 371.7); f('Roboto', 'italic', 9); T('On Behalf of The Institution :', 389);
  let d = 0; const ins = String(r.i || '-').toUpperCase(), zi = pas(ins, 'Roboto', 'bolditalic', 16, 500, 11); d += blok(ins, 'Roboto', 'bolditalic', zi, 404.9, 500, 18);
  f('Roboto', 'normal', 12); T('Telah Mengikuti dan Menyelesaikan Pendidikan Dan Latihan :', 428.7 + d); f('Roboto', 'italic', 9); T('Has Successfully Attended & Completed Education And Training:', 446 + d);
  const kg = String(r.k || '').toUpperCase(), zk = pas(kg, 'Roboto', 'bolditalic', 16, 500, 13); d += blok(kg, 'Roboto', 'bolditalic', zk, 460 + d, 500, 18);
  f('Roboto', 'normal', 12); T('Diselenggarakan oleh :', 479.7 + d); f('Roboto', 'italic', 9); T('Held by :', 497 + d);
  f('Roboto', 'bold', 16); T('PT. LINTAS PENGEMBANGAN MANAJEMEN INDONESIA', 513.5 + d);
  f('Roboto', 'bold', 12); T(`${r.me || 'Offline'} System :`, 536.7 + d); T(rentang(r.m0, r.m1, ' - '), 555.5 + d);
  f('Roboto', 'bolditalic', 12); T('Sertifikat ini bersifat sementara dan dapat digunakan sebagaimana mestinya', 574.2 + d); T('Sampai sertifikat asli dikeluarkan oleh Kementrian Tenaga Kerja RI', 593 + d);
  f('Roboto', 'italic', 9); T('This certificate and can be used as intended Until the original certifikate is issued by the Indonesian Ministry of Manpower', 610.2 + d);
  f('Roboto', 'normal', 10); doc.text(`${KOTA}, ${tglPanjang(r.tt || r.m1)}`, 449.2, 699, { baseline: 'top', align: 'center' });
}

/** list = rekaman dh_surat (satu halaman per peserta) -> jsPDF */
export async function buatPdf(list, jenis) {
  const A = await siapkan(jenis), doc = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4', compress: true });
  pasangFont(doc, A.ff);
  list.forEach((r, i) => { if (i) doc.addPage(); (jenis === 'skl' ? halSkl : halStf)(doc, A, r); });
  doc.setProperties({ title: list.length === 1 ? `${JUDUL[jenis]} - ${list[0].n}` : JUDUL[jenis], author: 'PT Lintas Pengembangan Manajemen Indonesia' });
  return doc;
}
/** unduh satu / banyak surat; nama = nama berkas */
export async function unduh(list, jenis, nama) {
  const doc = await buatPdf(list, jenis), blob = doc.output('blob'), u = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = u; a.download = nama || (list.length === 1 ? namaBerkas(list[0], jenis) : `${JUDUL[jenis]}.pdf`); document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}
