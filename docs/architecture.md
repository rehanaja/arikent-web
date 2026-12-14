# Struktur route dan app shell

Konvensi kode ada di [coding-standards.md](coding-standards.md); langkah membuat halaman modul di
[adding-a-module.md](adding-a-module.md).

## Route

```
src/app/
  layout.tsx        # root: font, tema, TanStack Query, toaster
  page.tsx          # `/` → redirect ke /dashboard
  not-found.tsx     # 404
  error.tsx         # error di luar (app), termasuk dari layout (app)
  global-error.tsx  # error di root layout
  (app)/            # halaman aplikasi, terproteksi, memakai app shell
    layout.tsx
    error.tsx       # error halaman; sidebar dan header tetap tampil
    loading.tsx
    dashboard/
    sistem/status/
  (auth)/           # halaman publik tanpa app shell
    login/          # placeholder
  ui-demo/          # contoh komponen
```

Route group `(app)` dan `(auth)` tidak muncul di URL.

## Menu

Daftar menu ada di `src/config/navigation.ts`, mengikuti Figma "05 — Navigation Structure"
(struktur Owner). Item tanpa `href` ditampilkan nonaktif. Saat halaman modul dibuat, isi `href`
item tersebut (diperiksa typecheck lewat `typedRoutes`).

Judul header dan breadcrumb diturunkan dari daftar yang sama.

## App shell (`src/components/layout`)

- Layar ≥ 1024 px: sidebar 272 px, bisa diciutkan menjadi rail 72 px (tersimpan di
  `localStorage`). Di bawahnya: drawer.
- Pencarian, notifikasi, dan menu akun masih placeholder.
- Belum dipakai dari Figma: bottom bar mobile dan tabs (menunggu halaman yang membutuhkannya).
- Menu tanpa hak View disembunyikan (lihat [security.md](security.md)).

## Komponen halaman (`src/components/common`)

| Komponen        | Fungsi                                                          |
| --------------- | --------------------------------------------------------------- |
| `PageHeader`    | `h1`, deskripsi, dan aksi halaman                               |
| `EmptyState`    | Data kosong, tidak ditemukan, atau gagal                        |
| `ConfirmDialog` | Konfirmasi aksi; tombol nonaktif selama `onConfirm` berjalan    |
| `ErrorFallback` | Isi `error.tsx`; pesan asli error tidak ditampilkan ke pengguna |

## Fitur (`src/features/<modul>/`)

Halaman di `app/` tipis; logikanya di folder fitur. Contoh referensi: `features/system-status`
(halaman `/sistem/status`: proxy → API client → TanStack Query → UI).

```
features/system-status/
  api.ts              # query key dan queryOptions (tipe dari OpenAPI)
  status.ts           # logika murni: respons API → tampilan
  system-status.tsx   # komponen halaman
  index.ts            # yang boleh diimpor dari luar fitur
```

`unwrap(…, { acceptError })` dipakai bila body non-2xx adalah hasil, seperti 503 pada
`/api/health/ready`.
