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
  common/     # komponen bersama milik aplikasi (mis. ThemeToggle)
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

  - `dialog.tsx`: teks tombol tutup `Close` → `Tutup` (UI berbahasa Indonesia).

- Aturan `@typescript-eslint/consistent-type-imports` dimatikan khusus untuk
  `src/components/ui/**` karena pola `import * as React from 'react'` bawaan shadcn.
- Prettier (dengan `prettier-plugin-tailwindcss`) tetap merapikan file `ui/`, termasuk
  urutan class Tailwind.

## Design token

Semua warna, radius, dan font memakai CSS variable di `src/app/globals.css`:

- `:root` untuk tema terang, `.dark` untuk tema gelap (warna dalam `oklch`).
- `@theme inline` memetakan variable ke utilitas Tailwind, mis. `--primary` → `bg-primary`.
- Gunakan token semantik (`bg-background`, `text-muted-foreground`, `border-border`,
  `bg-destructive`), **bukan** warna mentah (`bg-zinc-900`, `#fff`), agar kedua tema konsisten.
- Font: Geist lewat `next/font/google` (`--font-sans`), dipasang di `src/app/layout.tsx`.

Kontras (WCAG AA, teks ≥ 4,5:1):

- `muted-foreground` di atas `background`: sekitar 4,7:1 (terang) dan 7,6:1 (gelap).
- `--destructive` mode terang digelapkan dari bawaan shadcn (`oklch(0.577 0.245 27.325)`)
  menjadi `oklch(0.49 0.2 27.325)`. Teks destructive di atas latar `destructive/10`
  menjadi sekitar 5,8:1 dan 4,7:1 saat hover (`/20`); sebelumnya 4,0:1 dan 3,3:1.
- **Belum memenuhi** WCAG 1.4.11 (kontras non-teks 3:1): `--border` dan `--input` mode
  terang (`oklch(0.922 0 0)`) sekitar 1,3:1 di atas putih. Ini bawaan shadcn; ditinjau saat
  pola form dibuat (W-06).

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
Halaman ini dihapus atau dipindah setelah app shell (W-07) tersedia.
