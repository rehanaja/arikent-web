# arikent-web

Frontend Arikent ERP, dibangun dengan Next.js (App Router), React, dan TypeScript.
Backend-nya ada di [arikent-api](https://github.com/rehanaja/arikent-api).

> Status: foundation selesai (W-01..W-13). Belum ada modul bisnis; form masuk juga belum ada.

## Ringkasan

Aplikasi web untuk operasional Arikent Entertainment: app shell dengan menu per hak akses, client API
bertipe dari OpenAPI, TanStack Query, form, dan tabel berpaginasi yang siap dipakai modul.

## Stack

| Komponen              | Versi                        |
| --------------------- | ---------------------------- |
| Node.js               | 26 (lihat `.nvmrc`)          |
| pnpm                  | 12 (lewat `packageManager`)  |
| Next.js               | 16.5 (App Router, Turbopack) |
| React                 | 19.3                         |
| TypeScript            | 6.0 (strict)                 |
| ESLint / Prettier     | 10 / 3                       |
| Tailwind CSS          | 4.3                          |
| shadcn/ui             | CLI 4.24, base Radix         |
| openapi-fetch         | 0.17 (+ openapi-typescript)  |
| TanStack Query        | 5.108                        |
| TanStack Table        | 9.3                          |
| React Hook Form / Zod | 7.93 / 4.6                   |
| Vitest / Playwright   | 5.1 / 1.66 (MSW 3)           |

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

Tanpa arikent-api, aplikasi tetap terbuka di `pnpm dev` (mode auth `dev`); halaman Status Sistem
akan menampilkan API tidak terjangkau.

Port 3001 dipakai karena port 3000 dipakai arikent-api.
Request ke `/api/*` diteruskan ke arikent-api (`API_URL`), lihat
[docs/configuration.md](docs/configuration.md).

## Hubungan dengan arikent-api

- Data, sesi, dan hak akses berasal dari [arikent-api](https://github.com/rehanaja/arikent-api);
  web tidak punya database sendiri.
- Tipe API dibuat dari `openapi.json` repo itu (`pnpm api:types`), yang diharapkan berada di
  `../arikent-api`. Hasilnya di-commit, jadi repo API tidak diperlukan untuk menjalankan web.
- Untuk menjalankan keduanya: lihat
  [docs/configuration.md](docs/configuration.md#menjalankan-bersama-arikent-api).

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
| `pnpm test`         | Test unit dan komponen                            |
| `pnpm test:watch`   | Test dalam mode pantau                            |
| `pnpm test:cov`     | Test dengan coverage                              |
| `pnpm test:e2e`     | Smoke Playwright (lihat docs/testing.md)          |
| `pnpm api:types`    | Membuat ulang tipe API dari OpenAPI arikent-api   |

## Struktur

```
src/
  app/              # route App Router: (app), (auth), boundary error, ui-demo
  features/         # satu folder per modul (contoh: system-status)
  components/
    ui/             # komponen shadcn/ui hasil generate
    common/         # komponen bersama aplikasi (DataTable, form, dll.)
    layout/         # app shell: sidebar, header, breadcrumb
    providers/      # provider React (tema, TanStack Query)
  config/           # env tervalidasi Zod dan daftar menu
  lib/
    api/            # client arikent-api, ApiError, tipe OpenAPI
    auth/           # sesi dan hak akses
    format/         # format uang (IDR) dan tanggal (Asia/Jakarta)
    form/           # pemetaan error server, pesan Zod Indonesia
    query/          # TanStack Query: client, retry, error global, query key
    url/            # parameter pagination di URL
  test/             # setup Vitest, MSW, helper render
  proxy.ts          # pengalihan ke /login pada mode auth `api`
e2e/                # smoke Playwright dan API tiruan
scripts/            # script tooling (api:types)
docs/               # dokumentasi teknis
```

## CI

GitHub Actions menjalankan format, lint, typecheck, test, build, smoke Playwright, dan audit
dependency di setiap Pull Request dan push ke `main`. Rincian di [CONTRIBUTING.md](CONTRIBUTING.md).

## Dokumentasi

Mulai dari sini untuk mengerjakan fitur:

- [Menambah modul baru](docs/adding-a-module.md)
- [Standar kode](docs/coding-standards.md)

Rujukan:

- [Struktur route dan app shell](docs/architecture.md)
- [Konfigurasi dan proxy API](docs/configuration.md)
- [API client, error, dan format](docs/api-client.md)
- [Data fetching (TanStack Query)](docs/data-fetching.md)
- [Form dan pemetaan error server](docs/forms.md)
- [UI: Tailwind CSS, shadcn/ui, dan tema](docs/ui.md)
- [Sesi, hak akses, dan batas keamanan klien](docs/security.md)
- [Testing](docs/testing.md)
- [Panduan kontribusi dan CI](CONTRIBUTING.md)
