# UI: Tailwind CSS, shadcn/ui, dan Tema

## Stack

- **Tailwind CSS v4**, dikonfigurasi lewat CSS (`src/app/globals.css`) dan `postcss.config.mjs`.
  Tidak ada `tailwind.config.*`.
- **shadcn/ui** dengan base **Radix** (`radix-ui`) dan style `radix-nova`, ikon `lucide-react`.
  Konfigurasi CLI di `components.json`.
- **next-themes** untuk tema `light` / `dark` / `system`.
- **sonner** untuk toast.
- Utilitas `cn()` dari paket `cn` (resmi shadcn, pengganti `clsx` + `tailwind-merge`).
  Komponen hasil generate di `ui/` mengimpornya langsung dari `'cn'`; kode aplikasi
  memakai `@/lib/utils` yang mengekspor ulang fungsi yang sama.

## Struktur

```
src/components/
  ui/         # hasil generate shadcn — jangan diedit manual
  common/     # komponen bersama milik aplikasi (mis. DataTable, ThemeToggle)
  layout/     # app shell (lihat architecture.md)
  providers/  # provider React (mis. ThemeProvider)
```

## Menambah komponen shadcn

```bash
pnpm exec shadcn add <nama-komponen>
pnpm format
```

- CLI memakai versi `shadcn` yang dipatok di `devDependencies`, bukan `pnpm dlx`.
- Jika CLI menambah dependency, patok versinya exact (`pnpm add -E paket@versi`).
- File di `src/components/ui/` **tidak diedit manual**. Kebutuhan khusus dibuat sebagai
  komponen pembungkus di `src/components/common/`. Bila terpaksa mengubah file `ui/`,
  catat alasannya di PR dan di daftar di bawah, lalu ulangi perubahan setelah
  `shadcn add --overwrite`.

  Perubahan manual yang diizinkan saat ini:

  - `dialog.tsx`: teks tombol tutup `Close` → `Tutup` (UI berbahasa Indonesia), dan pola bottom sheet pada layar mobile (`< sm`) sesuai Figma M02.
  - Penyesuaian desain sistem Figma: `button`, `input`, `textarea`, `select`, `checkbox`,
    `radio-group`, `switch`, `calendar` (ukuran, warna, state), `label` dan `field` (tipografi),
    `card`, `dialog`, `dropdown-menu`, `popover`, `table`, `sheet`, `alert-dialog`
    (permukaan Glass/solid).
  - `sheet.tsx`, `breadcrumb.tsx`: teks untuk pembaca layar diterjemahkan.

- Aturan `@typescript-eslint/consistent-type-imports` dimatikan khusus untuk
  `src/components/ui/**` karena pola `import * as React from 'react'` bawaan shadcn.
- Prettier (dengan `prettier-plugin-tailwindcss`) tetap merapikan file `ui/`, termasuk
  urutan class Tailwind.

## Desain sistem (Figma)

Sumber: file Figma "ERP Arikent Entertainment" (halaman 02 Color & Themes dan 04 Components).

- Warna, radius, bayangan, dan font memakai CSS variable di `src/app/globals.css`; namanya
  mengikuti konvensi shadcn, nilainya dari token semantic Figma (`action/primary` → `--primary`,
  `surface/canvas` → `--background`, `border/strong` → `--input`, `text/secondary` →
  `--muted-foreground`, `text/muted` → `--placeholder`).
- Gunakan token semantik (`bg-card`, `text-muted-foreground`, `bg-success`), bukan warna mentah.
- Font: Inter lewat `next/font/google`.
- Tinggi kontrol: 48 px di layar sempit, 40 px mulai `md`; tombol kecil 32 px.

### Tema Glass

- Latar `public/theme/glass-{light,dark}.svg` dipasang di `body::before`.
- `glass-panel` (kartu, section), `glass-bar` (sidebar, topbar), `glass-modal` (dialog, drawer),
  `glass-subtle` (kartu di dalam panel). Tanpa `backdrop-filter` atau saat
  `prefers-reduced-transparency`, permukaannya solid.
- Input, select, menu, tabel, dan tombol tetap solid. Maksimal dua lapis kaca.

### Komponen di `src/components/common`

`SearchInput`, `DateField` (ketik `DD / MM / YYYY` atau pilih), `DatePicker` (tunggal/rentang),
`ChoiceRow` (baris checkbox/radio/switch), dan komponen form (`docs/forms.md`).

### Penyimpangan dari Figma

- Tombol berisi warna mendapat outline saat fokus keyboard; border fokus di Figma sewarna
  isiannya sehingga tidak terlihat.
- Teks antarmuka berbahasa Indonesia ("Terapkan tanggal", nama hari).

### Kontras

Varian `link` (`text-primary`) di atas panel kaca pada bagian latar paling jingga sekitar
3,9:1 (di bawah 4,5:1, perkiraan). Pakai di permukaan solid.

## Tema

- `ThemeProvider` (`src/components/providers/theme-provider.tsx`) memasang class `.dark`
  pada `<html>`. Default `system` mengikuti preferensi OS.
- Pilihan disimpan di `localStorage` (`theme`). Nilainya sama dengan kolom
  `users.theme_pref` di arikent-api; sinkronisasi ke API menyusul setelah endpoint user ada.
- Script next-themes berjalan sebelum hydration, jadi tidak ada flicker saat reload.
  `<html>` memakai `suppressHydrationWarning` karena class-nya diubah oleh script tersebut.
- Komponen yang tampilannya bergantung pada tema sebaiknya memakai varian `dark:` di CSS,
  bukan membaca `useTheme()` saat render, agar HTML server dan klien identik.
- `ThemeToggle` (`src/components/common/theme-toggle.tsx`) menyediakan pilihan
  Terang / Gelap / Ikuti sistem.

## Halaman contoh

`/ui-demo` menampilkan komponen dasar di semua tema (tidak diindeks mesin pencari).
Halaman ini berada di luar app shell, tidak ada di menu, dan hanya ada pada mode auth `dev`
(404 pada build biasa).

## DataTable

`DataTable` (`@/components/common/data-table`) untuk semua endpoint daftar. Halaman baru cukup
mendefinisikan kolom dan query:

```tsx
'use client';

const column = createDataColumns<ClientDto>();
// Di luar komponen agar referensinya stabil.
const columns = column.columns([
  column.accessor('name', { header: 'Nama' }),
  column.accessor('waNumber', { header: 'WhatsApp' }),
]);

export function ClientTable() {
  return (
    <DataTable
      label="Daftar klien"
      columns={columns}
      getRowId={(client) => client.id}
      query={(params) =>
        queryOptions({
          queryKey: clientKeys.list(params),
          queryFn: ({ signal }) =>
            unwrap(api.GET('/api/v1/clients', { params: { query: params }, signal })),
        })
      }
    />
  );
}
```

- `page` dan `limit` disimpan di URL (`usePaginationParams`), jadi bisa dimuat ulang dan dibagikan.
  Nilai tidak valid memakai default (1 dan 20), `limit` di atas 100 dipangkas ke 100.
- Halaman yang memakai tabel harus membungkusnya dengan `<Suspense>`.
- Satu halaman hanya bisa memuat satu `DataTable` (nama parameter URL sama).
- Loading, kosong, halaman di luar jangkauan, dan error (dengan "Coba lagi") sudah ditangani;
  error tidak memunculkan toast global.
- Kolom angka/uang: `meta: { align: 'right' }`.
- Parameter filter yang ditambahkan nanti harus ikut masuk query key dan mengembalikan `page` ke 1.
  Pengurutan belum tersedia.

## Blok halaman modul

Halaman modul disusun dari komponen bersama berikut; jangan membuat varian per fitur.

| Kebutuhan                            | Pakai                                                     |
| ------------------------------------ | --------------------------------------------------------- |
| Panel berjudul                       | `components/common/section`                               |
| Daftar berhalaman                    | `DataTable` (halaman di URL, butuh `<Suspense>`)          |
| Daftar pendek tanpa halaman          | `components/common/list-table`                            |
| Filter yang disimpan di URL          | `components/common/filters` (`lib/url/use-filter-params`) |
| Rincian "label: nilai"               | `components/common/details`                               |
| Memuat dan gagal untuk satu query    | `components/common/query-state`                           |
| Form tambah/ubah dan konfirmasi aksi | `components/common/form/form-dialog`                      |

`FormDialog` menerima daftar `FieldSpec` (`components/common/form/fields.ts`): teks, angka,
uang, tanggal, waktu, pilihan, centang, baris berulang, berkas, dan pilihan dari server
(`lookup`). Tanpa `fields`, dialog menjadi konfirmasi. Nilai dibaca lewat `FormValues`.

Tombol aksi ditampilkan menurut `useCan`; server tetap penentu akhir.
