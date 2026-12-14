# Keamanan di klien

## Batas utama

**Pemeriksaan hak di UI hanya kenyamanan.** Menyembunyikan menu, tombol, atau halaman tidak
mengamankan apa pun; setiap request tetap harus diperiksa oleh arikent-api (guard default-deny).
Jangan menganggap data aman karena UI tidak menampilkannya.

## Sesi

- Sesi dipegang arikent-api lewat cookie `arikent_sid` (`HttpOnly`, `SameSite=Lax`, `Secure` di
  production). JavaScript tidak bisa membacanya, dan tidak ada token yang disimpan di
  `localStorage`. Request lewat proxy `/api/*` sehingga cookie first-party.
- Masa berlaku ditentukan server.
- `src/proxy.ts` mengalihkan halaman `(app)` ke `/login` bila cookie tidak ada. Ia hanya
  memeriksa keberadaannya.
- `SessionProvider` memuat `GET /api/v1/auth/me` sebelum halaman dirender. Data sesi hanya ada
  di memori.
- `UNAUTHENTICATED` dari query/mutation mana pun memuat ulang ke `/login?next=…`, sehingga cache
  data pengguna terbuang.
- `next` disaring `safeNextPath()`: hanya path di aplikasi ini. Form masuk wajib memakainya.
- Akun yang masih wajib ganti password hanya melihat form ganti password dan tombol Keluar.
- Halaman publik: `/login`, `/pemulihan`, `/pemulihan/verifikasi`. Token pemulihan dibaca dari
  fragmen URL (tidak terkirim ke server) dan dikirim lewat POST.

### Mode

`NEXT_PUBLIC_AUTH_MODE` ditentukan `next.config.ts` dan ditanam ke bundle klien, server, dan proxy;
mengubah env saat `next start` tidak berpengaruh. Build production ber-mode `dev` ditolak, kecuali
`ALLOW_DEV_AUTH_BUILD=1` (dipakai smoke test; hasilnya di `.next-e2e`, bukan `.next`).

| Nilai | Perilaku                                                               |
| ----- | ---------------------------------------------------------------------- |
| `dev` | Semua hak tanpa login, tanpa memanggil `/auth/me`. Default `next dev`. |
| `api` | Sesi dari arikent-api, halaman diproteksi. Default build production.   |

Jangan memakai `dev` pada deployment. Untuk mencoba mode `api` secara lokal, buat akun Owner
dengan `pnpm owner:create` di arikent-api.

## Hak akses (RBAC)

Hak berbentuk `modul:tindakan` (`V` view, `C` create, `E` edit, `D` delete, `A` approve,
`X` export), sama dengan `role_permissions` di arikent-api. Daftar modul disalin manual ke
`src/lib/auth/permissions.ts`; perbarui bila backend menambah modul. `can()` juga mensyaratkan
View, seperti guard API.

```tsx
// Halaman modul
<RequirePermission module="invoice">…</RequirePermission>

// Aksi
<Can module="invoice" action="A">
  <Button>Setujui</Button>
</Can>
```

Sidebar menyembunyikan modul tanpa hak View. Respons `FORBIDDEN` pada query dilempar ke
`error.tsx`, yang menampilkan halaman akses ditolak; pada mutation muncul sebagai toast.

Belum ditangani di klien: pembatasan record/field per role (menyusul bersama API tiap modul).
