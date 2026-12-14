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
| Tailwind CSS    | 4.3                          |
| shadcn/ui       | CLI 4.24, base Radix         |
| openapi-fetch   | 0.17 (+ openapi-typescript)  |
| TanStack Query  | 5.108                        |
| React Hook Form | 7.93 (+ Zod 4)               |

Semua versi dependency dipatok exact. TypeScript tetap 6.0 karena `typescript-eslint` dan
`eslint-config-next` belum mendukung TypeScript 7.

## Prasyarat

- **Node.js 26** (lihat `.nvmrc`). Gunakan nvm-windows, fnm, atau installer resmi.
- **pnpm 12**. Versi pastinya dipatok di `package.json` (`packageManager`); pnpm 9.7+ yang terpasang
  akan otomatis memakai versi tersebut. Node 26 tidak lagi menyertakan Corepack.

## Instalasi

```bash
pnpm install
cp .env.example .env.local   # lalu sesuaikan, lihat docs/configuration.md
```

## Menjalankan

```bash
pnpm dev          # development, http://localhost:3001
pnpm build        # build production
pnpm start        # menjalankan hasil build, http://localhost:3001
```

Port 3001 dipakai karena port 3000 dipakai arikent-api.
Request ke `/api/*` diteruskan ke arikent-api (`API_URL`), lihat
[docs/configuration.md](docs/configuration.md).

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
| `pnpm test`         | Test unit dan komponen (lihat docs/testing.md)    |
| `pnpm test:e2e`     | Smoke Playwright                                  |
| `pnpm api:types`    | Membuat ulang tipe API dari OpenAPI arikent-api   |

## Struktur

```
src/
  app/              # route App Router: (app), (auth), boundary error
  components/
    ui/             # komponen shadcn/ui hasil generate
    common/         # komponen bersama aplikasi
    layout/         # app shell: sidebar, header, breadcrumb
    providers/      # provider React (tema, TanStack Query)
  config/           # env tervalidasi Zod dan daftar menu
  lib/
    api/            # client arikent-api, ApiError, tipe OpenAPI
    format/         # format uang (IDR) dan tanggal (Asia/Jakarta)
    query/          # TanStack Query: client, retry, error global, query key
    form/           # pemetaan error server, pesan Zod Indonesia
    utils.ts        # cn
scripts/            # script tooling (api:types)
docs/               # dokumentasi teknis
```

Struktur lengkap (`features/`, dll.) ditambahkan bertahap pada W-04..W-10.

## CI

GitHub Actions menjalankan format, lint, typecheck, test, build, smoke Playwright, dan audit
dependency di setiap Pull Request dan push ke `main`. Rincian di [CONTRIBUTING.md](CONTRIBUTING.md).

## Dokumentasi

- [Testing](docs/testing.md)
- [Panduan kontribusi](CONTRIBUTING.md)
- [Struktur route dan app shell](docs/architecture.md)
- [Sesi, hak akses, dan batas keamanan klien](docs/security.md)
- [Konfigurasi dan proxy API](docs/configuration.md)
- [UI: Tailwind CSS, shadcn/ui, dan tema](docs/ui.md)
- [API client, error, dan format](docs/api-client.md)
- [Data fetching (TanStack Query)](docs/data-fetching.md)
- [Form dan pemetaan error server](docs/forms.md)
