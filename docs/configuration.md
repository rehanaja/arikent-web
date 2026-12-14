# Konfigurasi dan Proxy API

## Environment

Salin `.env.example` ke `.env.local`, lalu sesuaikan. Semua file `.env*` kecuali
`.env.example` diabaikan git.

| Variabel  | Wajib | Contoh                  | Keterangan                                                                   |
| --------- | ----- | ----------------------- | ---------------------------------------------------------------------------- |
| `API_URL` | ya    | `http://localhost:3000` | Base URL arikent-api **tanpa** `/api`. Khusus server. Tujuan proxy `/api/*`. |

Belum ada variabel `NEXT_PUBLIC_*`.

### Validasi

Skema ada di `src/config/env.schema.ts` (Zod). Validasi berjalan saat `next.config.ts`
dimuat, sehingga `pnpm dev`, `pnpm build`, `pnpm start`, dan `pnpm typecheck` langsung
gagal bila env tidak valid, dengan pesan yang menyebut nama variabelnya:

```
EnvValidationError: Konfigurasi environment tidak valid:
  - API_URL: wajib diisi
Lihat .env.example dan docs/configuration.md.
```

- Nilai kosong (`API_URL=`) dianggap tidak diisi.
- `API_URL` harus `http`/`https`. Garis miring di akhir dibuang otomatis.

### Membaca env di kode

| Modul                 | Untuk                                                                                                                                          |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `@/config/env.server` | `serverEnv`, hanya di Server Component, Route Handler, Server Action. Ada `import 'server-only'`: build gagal bila terimpor ke komponen klien. |
| `@/config/env.client` | `clientEnv`, boleh di mana saja. Hanya berisi `NEXT_PUBLIC_*`.                                                                                 |

`process.env` hanya boleh dibaca di `src/config/` dan `next.config.ts` (dijaga ESLint).
Untuk menambah variabel:

1. Tambahkan ke `serverEnvSchema` atau `clientEnvSchema` di `env.schema.ts`.
2. Variabel klien: tulis literal di `env.client.ts`, mis.
   `NEXT_PUBLIC_FOO: process.env.NEXT_PUBLIC_FOO`. Next.js hanya meng-inline akses literal.
3. Perbarui `.env.example` dan tabel di atas.

## Proxy `/api/*` ke arikent-api

`next.config.ts` memasang rewrite:

```
/api/:path*  →  ${API_URL}/api/:path*
```

Browser selalu memanggil `/api/...` di origin web (mis. `http://localhost:3001/api/v1/...`).
Akibatnya:

- Cookie sesi dari API menjadi **first-party** untuk origin web.
- Tidak perlu CORS antara web dan API.
- Header request dan response diteruskan apa adanya, termasuk `X-Request-Id`
  (klien boleh mengirim ID sendiri, API mengembalikannya).
- Respons error API tetap berbentuk `ErrorResponse` JSON (lihat
  `arikent-api/docs/api-conventions.md`).
- Bila API tidak terjangkau, proxy mengembalikan `500 Internal Server Error` berupa teks
  biasa, **bukan** JSON. API client (W-04) wajib menangani kasus ini.

> **Penting:** tujuan rewrite dibekukan saat `next build` (tersimpan di
> `.next/routes-manifest.json`). Mengganti `API_URL` saat `next start` **tidak** mengubah
> tujuan proxy. Build ulang setiap kali `API_URL` berubah, termasuk saat satu artefak build
> dipakai di beberapa environment.

Rute `/api/*` dicadangkan untuk proxy; jangan membuat Route Handler di `src/app/api/`.

### Catatan untuk deployment arikent-api

Di belakang proxy ini, semua request ke API datang dari server Next.js. Agar rate limit
API tetap per IP klien, set `TRUST_PROXY` di arikent-api sesuai jumlah hop (mis. `1`), bukan
`true` (lihat `arikent-api/docs/security.md`). Diatur saat konfigurasi deployment.

## Menjalankan bersama arikent-api

```bash
# Terminal 1 — arikent-api (port 3000)
pnpm start:dev

# Terminal 2 — arikent-web (port 3001)
pnpm dev
```

Lalu buka `http://localhost:3001/api/health`: respons datang dari arikent-api.
