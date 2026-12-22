# Akun aplikasi Marketing

Menu panel admin **"Akun Marketing"** (di atas "Daftar Hadir & Dokumentasi") memuat `marketing/admin.html` lewat iframe, pola sama dengan Portal PIC (`pic/admin.html`).
Halaman ini HANYA mengelola akun: **Marketing** dan **Koordinator marketing** (login Firebase Auth email/kata sandi; username tanpa @ menjadi `username@marketing.ruangk3.com`).
Aplikasi marketingnya sendiri (jadwal, client, link pendaftaran peserta) masih berupa prototipe desain dan belum dipasang di repo.

## Data

| Node | Isi |
|---|---|
| `mk_akun/{uid}` | `{nama, user, hp, peran: "marketing" \| "koordinator", aktif, dibuat}` (uid = Firebase Auth) |

## Aturan Firebase (WAJIB dipasang Adrian)

Firebase Console → Realtime Database → Rules, di dalam node `artifacts/k3-kebakaran-app-v5/public/data` (sejajar `dh_pic`):

```json
"mk_akun": {
  ".read": "auth != null && auth.token.firebase.sign_in_provider == 'anonymous'",
  ".write": "auth != null && auth.token.firebase.sign_in_provider == 'anonymous'",
  "$uid": { ".read": "auth != null && auth.uid == $uid" }
}
```

Sama seperti `dh_pic`: panel admin (login anonim) membaca & menulis daftar akun; pemilik akun hanya bisa membaca profilnya sendiri (untuk tahu perannya saat aplikasi marketing dipasang nanti).
Login **Email/Password** di Firebase Authentication sudah aktif (dipakai Portal PIC).
