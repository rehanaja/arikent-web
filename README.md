# arikent-web

Frontend Arikent ERP, dibangun dengan Next.js (App Router), React, dan TypeScript.
Backend-nya ada di [arikent-api](https://github.com/rehanaja/arikent-api).

> Status: foundation (W-01..W-13). Belum ada modul bisnis.

## Stack

| Komponen        | Versi                        |
| --------------- | ---------------------------- |
| Node.js         | 26 (lihat `.nvmrc`)          |
| pnpm            | 12 (lewat `packageManager`)  |
| Next.js         | 16.5 (App Router, Turbopack) |
| React           | 19.3                         |
| TypeScript      | 6.0 (strict)                 |
| ESLint/Prettier | 10 / 3                       |

Semua versi dependency dipatok exact. TypeScript tetap 6.0 karena `typescript-eslint` dan
`eslint-config-next` belum mendukung TypeScript 7.

## Prasyarat

- **Node.js 26** (lihat `.nvmrc`). Gunakan nvm-windows, fnm, atau installer resmi.
- **pnpm 12**. Versi pastinya dipatok di `package.json` (`packageManager`); pnpm 9.7+ yang terpasang
  akan otomatis memakai versi tersebut. Node 26 tidak lagi menyertakan Corepack.

## Instalasi

```bash
pnpm install
```

## Menjalankan

```bash
pnpm dev          # development, http://localhost:3001
pnpm build        # build production
pnpm start        # menjalankan hasil build, http://localhost:3001
```

Port 3001 dipakai karena port 3000 dipakai arikent-api.

## Script

| Script              | Fungsi                                            |
| ------------------- | ------------------------------------------------- |
| `pnpm dev`          | Server development                                |
| `pnpm build`        | Build production                                  |
| `pnpm start`        | Menjalankan build production                      |
| `pnpm lint`         | ESLint, gagal bila ada warning                    |
| `pnpm lint:fix`     | ESLint dengan perbaikan otomatis                  |
| `pnpm format`       | Merapikan kode dengan Prettier                    |
| `pnpm format:check` | Memeriksa format tanpa mengubah file              |
| `pnpm typecheck`    | Membuat tipe route Next.js lalu menjalankan `tsc` |

## Struktur

```
src/
  app/        # route App Router (layout, page)
```

Struktur lengkap (`components/`, `features/`, `lib/`, `config/`) ditambahkan bertahap
pada W-02..W-10.
