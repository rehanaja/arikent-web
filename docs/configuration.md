# Konfigurasi dan Proxy API

## Environment

Salin `.env.example` ke `.env.local`, lalu sesuaikan. Semua file `.env*` kecuali
`.env.example` diabaikan git.

| Variabel                | Wajib | Contoh                  | Keterangan                                                                   |
| ----------------------- | ----- | ----------------------- | ---------------------------------------------------------------------------- |
| `API_URL`               | ya    | `http://localhost:3000` | Origin arikent-api (**tanpa** `/api`). Khusus server. Tujuan proxy `/api/*`. |
| `NEXT_PUBLIC_AUTH_MODE` | tidak | `api`                   | `dev` atau `api`, di-inline saat build ([security.md](security.md#mode)).    |

Variabel khusus smoke test (`E2E_*`) ada di [testing.md](testing.md).

### Validasi

Skema ada di `src/config/env.schema.ts` (Zod). Validasi berjalan saat `next.config.ts`
dimuat, sehingga `pnpm dev`, `pnpm build`, `pnpm start`, dan `pnpm typecheck` langsung
gagal bila env tidak valid, dengan pesan yang menyebut nama variabelnya:

```
EnvValidationError: Konfigurasi environment tidak valid:
  - API_URL: wajib diisi
Lihat .env.example dan docs/configuration.md.
```

- Nilai kosong (`API_URL=`) dianggap tidak diisi (`wajib diisi`). Variabel yang diisi tetapi
  salah memakai pesan validasinya sendiri.
- `API_URL` harus origin `http`/`https` saja: tanpa path (termasuk `/api`), query, hash,
  atau kredensial `user:password@`. Garis miring di akhir dibuang otomatis.
- Validasi juga berjalan saat `next start`, walau di sana nilai `API_URL` tidak lagi
  dipakai untuk proxy (lihat bagian Proxy). CI dan build container wajib menyediakan
  `API_URL` untuk `typecheck` dan `build`.

### Membaca env di kode

| Modul                 | Untuk                                                                                                                                          |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `@/config/env.server` | `serverEnv`, hanya di Server Component, Route Handler, Server Action. Ada `import 'server-only'`: build gagal bila terimpor ke komponen klien. |
| `@/config/env.client` | `clientEnv`, boleh di mana saja. Hanya berisi `NEXT_PUBLIC_*`.                                                                                 |

`process.env` hanya boleh dibaca di `src/config/` dan file konfigurasi tooling di root
(`*.config.ts`, mis. `next.config.ts`). Aturan ESLint ini sintaktis: akses langsung
(`process.env.X`, `process['env']`, destructuring, `import { env } from 'node:process'`)
terdeteksi, tetapi alias seperti `const p = process; p.env` tidak. Untuk menambah variabel:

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

- Cookie sesi dari API menjadi **first-party** untuk origin web, selama API **tidak**
  menyetel atribut `Domain` pada cookie (saat ini tidak).
- Tidak perlu CORS antara web dan API.
- Respons error API tetap berbentuk `ErrorResponse` JSON (lihat
  `arikent-api/docs/api-conventions.md`).

### Header yang diteruskan

| Arah     | Perilaku                                                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Request  | Cookie, `X-Request-Id`, dan header aplikasi lain diteruskan.                                                                                |
| Request  | `Host` **diganti** menjadi host API; host asal dikirim di `X-Forwarded-Host`.                                                               |
| Request  | Next.js **tidak** menambah `X-Forwarded-For` maupun `X-Forwarded-Proto`. Nilai yang dikirim klien diteruskan apa adanya (bisa dipalsukan).  |
| Response | Header API (`X-Request-Id`, `Set-Cookie`, `Content-Type`, dll.) diteruskan ke browser.                                                      |
| Response | Redirect API diteruskan apa adanya: `Location` absolut ke URL internal API ikut terlihat browser. API sebaiknya memakai `Location` relatif. |

### Batas dan kegagalan

- API tidak terjangkau, atau tidak merespons dalam **30 detik** (timeout bawaan proxy
  Next.js): proxy mengembalikan `500 Internal Server Error` berupa teks biasa, **bukan**
  JSON, tanpa `X-Request-Id`. API client (W-04) wajib menangani kasus ini.
- Body request di atas **10 MB** dipotong oleh Next.js (opsi `experimental.proxyClientMaxBodySize`, default 10 MB).
  Batas body API sendiri saat ini 100 kb, jadi belum berdampak; tinjau saat ada upload file.
- Path berakhiran `/` dialihkan (308) ke path tanpa `/`, mis. `/api/health/` → `/api/health`.

> **Penting:** tujuan rewrite dibekukan saat `next build` (tersimpan di
> `.next/routes-manifest.json`). Mengganti `API_URL` saat `next start` **tidak** mengubah
> tujuan proxy. Build ulang setiap kali `API_URL` berubah, termasuk saat satu artefak build
> dipakai di beberapa environment.

Rute `/api/*` dicadangkan untuk proxy; jangan membuat Route Handler di `src/app/api/`.

### Catatan untuk deployment arikent-api: IP klien dan rate limit

Di belakang proxy ini, koneksi ke API selalu datang dari server Next.js, dan Next.js
tidak menambah `X-Forwarded-For`. Akibatnya:

- Dengan `TRUST_PROXY=false` (default arikent-api), API melihat IP server Next.js: semua
  pengguna berbagi satu kuota rate limit.
- Mengaktifkan `TRUST_PROXY` **tidak** memperbaiki hal itu bila tidak ada pihak yang
  mengisi `X-Forwarded-For` dengan benar. Justru `X-Forwarded-For` palsu dari klien
  diteruskan Next.js, sehingga klien bisa melewati rate limit per IP.

Aturannya: biarkan `TRUST_PROXY=false`, **kecuali** ada reverse proxy atau load balancer di
depan Next.js yang menimpa/menambah `X-Forwarded-For`, lalu set `TRUST_PROXY` ke jumlah hop
yang tepat (lihat `arikent-api/docs/security.md`). Mengisi `X-Forwarded-For` dari Next.js
sendiri (mis. lewat `src/proxy.ts`) adalah pekerjaan terpisah.

## Menjalankan bersama arikent-api

```bash
# Terminal 1 — arikent-api (port 3000)
pnpm start:dev

# Terminal 2 — arikent-web (port 3001)
pnpm dev
```

Lalu buka `http://localhost:3001/api/health`: respons datang dari arikent-api.
