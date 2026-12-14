# Testing

| Perintah          | Isi                                       |
| ----------------- | ----------------------------------------- |
| `pnpm test`       | Unit dan komponen (Vitest, jsdom, MSW)    |
| `pnpm test:watch` | Sama, mode pantau                         |
| `pnpm test:cov`   | Dengan coverage; `src/lib/**` minimal 80% |
| `pnpm test:e2e`   | Smoke Playwright di Chromium headless     |

## Unit dan komponen

- File `*.test.ts(x)` di sebelah kode yang diuji.
- Test tidak memanggil API nyata: MSW mencegat `fetch`. Request tanpa handler menggagalkan test.
- Handler "sehat" bersama ada di `src/test/handlers.ts`; skenario lain lewat `server.use(…)`
  (`{ once: true }` untuk gagal sekali). `errorBody()` membuat body `ErrorResponse`.
- `renderWithProviders(ui, { session })` (`src/test/render.tsx`) memasang tema, QueryClient asli
  tanpa retry, sesi, tooltip, dan toaster; mengembalikan `user` (user-event).
- `next/navigation` ditiru (`src/test/next-navigation.ts`) dan membaca URL jsdom.
- Kode tanpa DOM (mis. `proxy.ts`): tambahkan `// @vitest-environment node`.
- Cari elemen lewat role dan nama aksesibel, bukan kelas CSS.

## Smoke end-to-end

Sekali saja, unduh browsernya:

```sh
pnpm exec playwright install chromium
```

Atau pakai Chrome terpasang dengan env `E2E_BROWSER_CHANNEL=chrome`.

Playwright menjalankan sendiri `pnpm build`, server di port 3102, dan API tiruan di port 3101
(`e2e/mock-api.ts`). Build memakai mode auth `dev`; setelahnya jalankan `pnpm build` lagi bila
butuh hasil build biasa. Untuk menguji terhadap arikent-api yang sudah berjalan, set
`E2E_API_URL`, mis. `http://localhost:3000`.

CI menjalankan `pnpm test:cov` dan `pnpm test:e2e` ([CONTRIBUTING.md](../CONTRIBUTING.md)).

Belum dicakup e2e: alur mode `api` (login, 401, 403); itu diuji di level komponen.
