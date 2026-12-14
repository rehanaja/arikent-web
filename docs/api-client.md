# API client, error, dan format

Kode di `src/lib/api` dan `src/lib/format` adalah satu-satunya jalan aplikasi memanggil
arikent-api dan menampilkan nilai uang dan tanggal darinya.

## Tipe dari OpenAPI

`src/lib/api/schema.d.ts` dibuat oleh [openapi-typescript](https://openapi-ts.dev) dari
`openapi.json` di repo arikent-api. **Jangan diedit manual**; file ini dikecualikan dari ESLint
dan Prettier.

```bash
pnpm api:types                      # dari ../arikent-api/openapi.json (working tree)
pnpm api:types --git origin/main    # dari openapi.json yang sudah di-commit pada ref itu
pnpm api:types path/ke/openapi.json # dari file lain
```

- Repo arikent-api diharapkan berada di sebelah repo ini (`../arikent-api`).
- Utamakan `--git origin/main` agar tipe hanya memuat endpoint yang sudah di-merge di API.
  Working tree arikent-api bisa berisi endpoint yang belum selesai.
- Commit `schema.d.ts` bersama perubahan yang memakainya. Bila kontrak API berubah, jalankan
  ulang script lalu `pnpm typecheck`: perbedaan kontrak muncul sebagai error tipe.
- Script memakai API programatik openapi-typescript karena CLI-nya salah membaca path yang
  mengandung spasi.
- openapi-typescript 7.13 mendeklarasikan peer `typescript@^5`; dengan TypeScript 6 hasilnya
  sudah diverifikasi (typecheck lulus) dan `pnpm install` hanya memberi peringatan peer.

Tipe bantu di `src/lib/api/types.ts`:

| Tipe                     | Isi                                             |
| ------------------------ | ----------------------------------------------- |
| `ApiSchema<'ClientDto'>` | Skema komponen OpenAPI berdasarkan nama         |
| `ErrorResponse`          | Body error arikent-api                          |
| `FieldError`             | Satu error validasi field (`VALIDATION_FAILED`) |
| `PaginationMeta`         | `{ page, limit, total, totalPages }`            |
| `PaginatedResponse<T>`   | `{ items: T[]; meta: PaginationMeta }`          |
| `PAGINATION`             | Default dan batas `page`/`limit` (maks. 100)    |

## Memanggil API

```ts
import { api, unwrap } from '@/lib/api';

const page = await unwrap(
  api.GET('/api/v1/clients', { params: { query: { page: 1, limit: 20 } } }),
);
const client = await unwrap(api.GET('/api/v1/clients/{id}', { params: { path: { id } } }));
```

- `api` adalah client [openapi-fetch](https://openapi-ts.dev/openapi-fetch/): path, parameter,
  body, dan hasil bertipe dari kontrak. Path ditulis lengkap (`/api/v1/...`) persis seperti di
  OpenAPI.
- Base URL kosong: request dikirim same-origin ke `/api/*`, lalu diteruskan proxy Next.js ke
  arikent-api (lihat [configuration.md](configuration.md)). Cookie sesi ikut terkirim
  (`credentials: 'include'`).
- Client ini dipakai di **browser** (Client Component, hook TanStack Query di W-05). Pemanggilan
  dari Server Component tidak membawa cookie pengguna dan belum didukung.
- `unwrap` mengembalikan `data` atau melempar `ApiError`. `signal` (`AbortSignal`) didukung;
  pembatalan dilempar sebagai `AbortError` apa adanya agar TanStack Query mengenalinya.

## ApiError

Semua kegagalan dibungkus menjadi `ApiError`:

| Kondisi                                                                          | `status`     | `code`                     |
| -------------------------------------------------------------------------------- | ------------ | -------------------------- |
| API membalas `ErrorResponse`                                                     | dari respons | dari body (`NOT_FOUND`, …) |
| Status bukan 2xx, body bukan `ErrorResponse` (mis. proxy 500 teks saat API mati) | dari respons | `INVALID_RESPONSE`         |
| Status 2xx, body bukan JSON                                                      | dari respons | `INVALID_RESPONSE`         |
| Request tidak sampai ke server (offline, ditolak)                                | `0`          | `NETWORK_ERROR`            |

Properti: `status`, `code`, `message`, `details`, `requestId`, `timestamp`, `path`, `cause`, dan
getter `fieldErrors` (array `FieldError` untuk `VALIDATION_FAILED`, selain itu kosong).

- **Bercabanglah pada `code`, bukan `message`.** `ErrorCode` berisi kode server (sejajar dengan
  enum `ErrorCode` arikent-api dan dicek tipe terhadap `schema.d.ts`) ditambah `NETWORK_ERROR` dan
  `INVALID_RESPONSE` yang hanya ada di klien.
- `message` dari server sudah dalam bahasa Indonesia dan boleh ditampilkan. Untuk
  `NETWORK_ERROR`/`INVALID_RESPONSE` pesannya ditetapkan klien.
- `requestId` diambil dari body, atau dari header `X-Request-Id` bila body tidak ada. Tampilkan
  atau catat nilainya agar masalah bisa dilacak di log API. Respons 500 dari proxy Next.js saat
  API mati tidak punya `requestId`.

```ts
import { ErrorCode, isApiError } from '@/lib/api';

try {
  await unwrap(api.POST('/api/v1/clients', { body }));
} catch (error) {
  if (isApiError(error) && error.code === ErrorCode.VALIDATION_FAILED) {
    for (const { field, constraints } of error.fieldErrors) {
      // tampilkan di field form (W-06)
    }
  }
  throw error;
}
```

## Format uang dan tanggal

```ts
import { formatDate, formatDateTime, formatRupiah } from '@/lib/format';
```

| Fungsi           | Masukan                   | Contoh                                                   |
| ---------------- | ------------------------- | -------------------------------------------------------- |
| `formatRupiah`   | string `Decimal` dari API | `'1500000'` → `Rp 1.500.000`, `'1250.5'` → `Rp 1.250,50` |
| `formatDate`     | ISO 8601 UTC              | `'2026-12-13T18:30:00.000Z'` → `14 Des 2026`             |
| `formatDateTime` | ISO 8601 UTC              | `'2026-12-14T03:11:29.105Z'` → `14 Des 2026, 10.11`      |

- Uang dikirim API sebagai string `Decimal` dan diformat **langsung dari string**, tanpa diubah
  ke `number`, sehingga nominal besar tidak kehilangan presisi. Nominal bulat tampil tanpa desimal;
  nominal berdesimal selalu dua angka (dibulatkan half-expand).
- Tanggal ditampilkan di zona `Asia/Jakarta` (`DISPLAY_TIME_ZONE`), apa pun zona waktu perangkat
  pengguna.
- `null`, `undefined` (dan string kosong untuk tanggal) → `—` (`EMPTY_VALUE`).
- Nilai yang bentuknya salah (mis. `'1e5'`, `'abc'`, tanggal tak valid) melempar `TypeError`
  karena itu pelanggaran kontrak API, bukan input pengguna.
- Formatter memakai `Intl` sehingga hasil server dan browser sama; tetap hindari memformat waktu
  "sekarang" saat render server untuk mencegah hydration mismatch.
