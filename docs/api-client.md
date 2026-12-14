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
- Header `schema.d.ts` mencatat sumbernya, termasuk SHA commit arikent-api bila memakai `--git`.
  Jalankan `git -C ../arikent-api fetch origin` dulu agar `origin/main` terbaru.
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
- Base URL kosong (bukan `/api/v1` seperti rencana awal di issue #4): path di OpenAPI sudah
  memuat `/api/v1`, dan endpoint health ada di `/api/health` tanpa versi. Request dikirim
  same-origin ke `/api/*`, lalu diteruskan proxy Next.js ke arikent-api (lihat
  [configuration.md](configuration.md)). Cookie sesi ikut terkirim (`credentials: 'include'`).
- Client ini dipakai di **browser** (Client Component, hook TanStack Query). Pemanggilan
  dari Server Component tidak membawa cookie pengguna dan belum didukung.
- `unwrap` mengembalikan `data` atau melempar `ApiError`. Untuk respons 204 atau body kosong,
  `data` adalah `undefined`.
- **Tidak ada timeout default.** Kirim `signal`: dari TanStack Query (`queryFn: ({ signal })`),
  atau `AbortSignal.timeout(ms)`. Pembatalan dilempar sebagai `AbortError` apa adanya agar
  TanStack Query mengenalinya; timeout menjadi `NETWORK_ERROR`.
- Body respons 2xx diperiksa dulu oleh middleware: harus kosong atau JSON valid. Unduhan file
  memakai `parseAs: 'blob'` (atau `'text'`) dan tidak ikut diperiksa.

## ApiError

Semua kegagalan dibungkus menjadi `ApiError`:

| Kondisi                                                                          | `status`     | `code`                     |
| -------------------------------------------------------------------------------- | ------------ | -------------------------- |
| API membalas `ErrorResponse`                                                     | dari respons | dari body (`NOT_FOUND`, …) |
| Status bukan 2xx, body bukan `ErrorResponse` (mis. proxy 500 teks saat API mati) | dari respons | `INVALID_RESPONSE`         |
| Status 2xx, body bukan JSON atau JSON rusak                                      | dari respons | `INVALID_RESPONSE`         |
| Request tidak sampai ke server (offline, ditolak) atau timeout                   | `0`          | `NETWORK_ERROR`            |

Error lain, misalnya bug kode atau body request yang tidak bisa dijadikan JSON, tidak dibungkus
dan dilempar apa adanya.

Properti: `status`, `code`, `message`, `details`, `requestId`, `timestamp`, `path`, `cause`, dan
getter `fieldErrors` (array `FieldError` untuk `VALIDATION_FAILED`, selain itu kosong).

- **Bercabanglah pada `code`, bukan `message`.** `ErrorCode` berisi kode server (sejajar dengan
  enum `ErrorCode` arikent-api) ditambah `NETWORK_ERROR` dan `INVALID_RESPONSE` yang hanya ada di
  klien. Setelah `pnpm api:types`, `typecheck` gagal bila backend menambah, menghapus, atau
  mengganti kode. Sebelum tipe dibuat ulang, kode baru dari server menjadi `INVALID_RESPONSE`
  (dengan `requestId` dari body).
- `message` dari server sudah dalam bahasa Indonesia dan boleh ditampilkan. Untuk
  `NETWORK_ERROR`/`INVALID_RESPONSE` pesannya ditetapkan klien.
- `requestId` diambil dari body, atau dari header `X-Request-Id` bila body tidak memuatnya.
  Tampilkan atau catat nilainya agar masalah bisa dilacak di log API. Respons 500 dari proxy
  Next.js saat API mati tidak punya `requestId`.
- `/api/health/ready` membalas 503 dengan body health check (bukan `ErrorResponse`). Untuk kasus
  seperti ini, `unwrap(…, { acceptError: (body, status) => … })` mengembalikan body tersebut
  sebagai hasil alih-alih melempar.
- Di test, request dicegat MSW ([testing.md](testing.md)). openapi-fetch menyimpan
  `globalThis.fetch` saat client dibuat, jadi `vi.stubGlobal('fetch')` tidak berpengaruh.

```ts
import { ErrorCode, isApiError } from '@/lib/api';

try {
  await unwrap(api.POST('/api/v1/clients', { body }));
} catch (error) {
  if (isApiError(error) && error.code === ErrorCode.VALIDATION_FAILED) {
    for (const { field, constraints } of error.fieldErrors) {
      // untuk form, pakai applyServerErrors (forms.md)
    }
  }
  throw error;
}
```

## Format uang dan tanggal

```ts
import { formatDate, formatDateTime, formatRupiah } from '@/lib/format';
```

| Fungsi           | Masukan                                     | Contoh                                                                       |
| ---------------- | ------------------------------------------- | ---------------------------------------------------------------------------- |
| `formatRupiah`   | `number` atau string desimal                | `1500000` → `Rp 1.500.000`, `'1250.5'` → `Rp 1.250,50`                       |
| `formatDate`     | ISO 8601 dengan zona, atau tanggal kalender | `'2026-12-13T18:30:00.000Z'` → `14 Des 2026`; `'2026-12-14'` → `14 Des 2026` |
| `formatDateTime` | ISO 8601 dengan zona                        | `'2026-12-14T03:11:29.105Z'` → `14 Des 2026, 10.11`                          |

- arikent-api mengirim uang sebagai `number` rupiah bulat (kolom `numeric(14,0)`, maksimal 14
  digit, masih di bawah `Number.MAX_SAFE_INTEGER`). String desimal juga diterima dan diformat
  **langsung dari string** tanpa diubah ke `number`. Nominal bulat tampil tanpa desimal; nominal
  berdesimal selalu dua angka (dibulatkan half-expand). Nol tidak diberi tanda minus.
- Tanggal-waktu ditampilkan di zona `Asia/Jakarta` (`DISPLAY_TIME_ZONE`), apa pun zona waktu
  perangkat pengguna. Tanggal-waktu tanpa zona (`2026-12-14T10:11:00`) ditolak karena akan dibaca
  dalam zona perangkat dan hasil server berbeda dengan browser.
- Tanggal kalender (`YYYY-MM-DD`, kolom `date` di API) tidak digeser zona waktu. Tanggal yang
  tidak ada (mis. `2026-02-30`) ditolak.
- `null`, `undefined` (dan string kosong untuk tanggal) → `—` (`EMPTY_VALUE`).
- Nilai yang bentuknya salah (mis. `NaN`, `'1e5'`, `'abc'`, `'1'` sebagai tanggal) melempar `TypeError`
  karena itu pelanggaran kontrak API, bukan input pengguna.
- Formatter memakai `Intl` sehingga hasil server dan browser sama; tetap hindari memformat waktu
  "sekarang" saat render server untuk mencegah hydration mismatch.
