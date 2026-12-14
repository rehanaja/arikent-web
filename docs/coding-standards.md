# Standar kode

Format dan sebagian besar aturan diperiksa otomatis (Prettier, ESLint tanpa warning, TypeScript
strict). Dokumen ini berisi konvensi yang tidak bisa diperiksa alat.

## Penamaan

| Hal                     | Aturan             | Contoh                         |
| ----------------------- | ------------------ | ------------------------------ |
| File dan folder         | `kebab-case`       | `client-table.tsx`, `use-x.ts` |
| Komponen dan tipe       | `PascalCase`       | `ClientTable`, `NavItem`       |
| Fungsi dan variabel     | `camelCase`        | `clientListQuery`              |
| Hook                    | awalan `use`       | `usePaginationParams`          |
| Konstanta tingkat modul | `UPPER_SNAKE_CASE` | `HEALTH_REFETCH_MS`            |
| Test                    | di sebelah kode    | `client-table.test.tsx`        |
| Nama teknis (kode)      | bahasa Inggris     | `status`, `permissions`        |
| Komentar, dokumentasi   | bahasa Indonesia   |                                |

Ekspor memakai named export; `default` hanya untuk file yang diwajibkan Next.js (`page`, `layout`,
`error`, dan file konfigurasi). Impor antarfolder memakai alias `@/`, di dalam satu folder `./`.

## Struktur fitur

```
src/features/<modul>/
  api.ts              # tipe, query key, queryOptions, fungsi mutation
  <modul>-page.tsx    # susunan halaman
  *.tsx               # komponen khusus fitur
  *.ts                # logika murni (mudah diuji)
  index.ts            # satu-satunya yang diimpor dari luar fitur
```

- `app/` hanya route: metadata dan memanggil komponen fitur.
- Fitur tidak mengimpor isi fitur lain selain lewat `index.ts`-nya.
- Dipakai lebih dari satu fitur → pindahkan ke `components/common` atau `lib`.
- `components/ui/` adalah hasil generate shadcn ([ui.md](ui.md)).

Langkah lengkap: [adding-a-module.md](adding-a-module.md).

## Server dan Client Component

- Server Component adalah default. Tambahkan `'use client'` hanya bila perlu state, event, hook,
  atau API browser, serendah mungkin di pohon komponen.
- Data dari arikent-api diambil **di klien** lewat TanStack Query: client API tidak membawa cookie
  pengguna bila dipanggil dari server ([api-client.md](api-client.md)).
- Rahasia dan `serverEnv` hanya di kode server. `process.env` hanya di `src/config/`
  ([configuration.md](configuration.md)).

## TypeScript

- Tanpa `any` dan tanpa `!`; persempit tipenya.
- Tipe data API diambil dari `ApiSchema<…>`, tidak ditulis ulang.
- Bercabang pada `ApiError.code`, bukan pada teks pesan.

## Teks antarmuka

- Bahasa Indonesia, kalimat biasa (bukan Judul Setiap Kata): "Coba lagi", "Periksa ulang".
- Nama modul mengikuti menu Figma dan boleh berbahasa Inggris (Clients, Invoice).
- Tombol menyebut tindakannya ("Simpan", "Arsipkan"), bukan "OK".
- Pesan error menjelaskan apa yang terjadi dan apa yang bisa dilakukan, tanpa detail teknis;
  sertakan ID permintaan bila ada.
- Termasuk teks untuk pembaca layar (`aria-label`, `sr-only`).
- Uang dan tanggal selalu lewat `@/lib/format`.

## Aksesibilitas

- Semua aksi bisa dijalankan dengan keyboard; fokus terlihat dan kembali ke pemicu setelah dialog.
- Setiap input punya label; tombol ikon punya `aria-label`.
- Status tidak disampaikan lewat warna saja.
- Layar 360 px tanpa gulir horizontal halaman.
