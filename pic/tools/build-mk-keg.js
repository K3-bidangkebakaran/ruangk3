#!/usr/bin/env node
/* Menyalin daftar nama kegiatan, kelas Damkar, program per bidang (PROG_BID) dan jenis alat PAPA (ALAT_GRUP)
   dari daftar-hadir/index.html ke marketing/kegiatan.js, agar aplikasi marketing selalu sama dengan Input Kegiatan.
   Jalankan ulang setiap daftar itu diubah di Daftar Hadir:  node pic/tools/build-mk-keg.js  (lalu naikkan VERSION marketing/sw.js) */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..'), src = fs.readFileSync(path.join(ROOT, 'daftar-hadir/index.html'), 'utf8');
const ambil = (awal, akhir) => { const i = src.indexOf(awal); if (i < 0) throw new Error('Tidak ditemukan: ' + awal); const j = src.indexOf(akhir, i); if (j < 0) throw new Error('Akhir tidak ditemukan: ' + akhir); return src.slice(i, j + akhir.length); };
const sel = ambil('<select id="f-jenis"', '</select>');
const JENIS = [...sel.matchAll(/<option value="([a-z0-9]+)">([^<]+)<\/option>/g)].map(m => [m[1], m[2].replace(/&amp;/g, '&')]);
const kode = [
  ambil('const J_DAMKAR =', ';'), ambil('const KELAS_DAMKAR =', ';'),
  ambil('const B3_RESCUE =', ';'), ambil('const B3_PROG =', ';'),
  ambil('const PROG_BID = {', '\n};'), ambil('Object.values(PROG_BID).forEach(', '});'),
  ambil('const ALAT_GRUP =', ';\n')
].join('\n') + '\nthis.out = { J_DAMKAR, J_ANGKAT, KELAS_DAMKAR, PROG_BID, ALAT_GRUP };';
const ctx = {}; vm.createContext(ctx); vm.runInContext(kode, ctx);
const o = ctx.out, PB = {};
Object.entries(o.PROG_BID).forEach(([k, v]) => { PB[k] = { j: v.j, s: v.s, n: v.n, prog: v.prog, ...(v.grup ? { grup: v.grup } : {}) }; });
if (!JENIS.length || !o.ALAT_GRUP.length || !Object.keys(PB).length) throw new Error('Data kosong, periksa pola daftar-hadir/index.html');
const out = `/* DIBUAT OTOMATIS oleh pic/tools/build-mk-keg.js dari daftar-hadir/index.html (Input Kegiatan). JANGAN diubah langsung. */
export const JENIS = ${JSON.stringify(JENIS)};
export const J_DAMKAR = ${JSON.stringify(o.J_DAMKAR)}, J_ANGKAT = ${JSON.stringify(o.J_ANGKAT)};
export const KELAS_DAMKAR = ${JSON.stringify(o.KELAS_DAMKAR)};
export const PROG_BID = ${JSON.stringify(PB)};
export const ALAT_GRUP = ${JSON.stringify(o.ALAT_GRUP)};
`;
fs.writeFileSync(path.join(ROOT, 'marketing/kegiatan.js'), out);
console.log(`marketing/kegiatan.js: ${(out.length / 1024).toFixed(0)} KB; ${JENIS.length} kegiatan, ${Object.keys(PB).length} bidang program, ${o.ALAT_GRUP.flatMap(g => g[1]).length} alat`);
