# Data fetching (TanStack Query)

Semua data dari arikent-api diambil lewat TanStack Query di atas client `@/lib/api`
(lihat [api-client.md](api-client.md)). Kode ada di `src/lib/query`, provider di
`src/components/providers/query-provider.tsx` (dipasang di root layout).

## Pola dasar

```ts
'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, unwrap } from '@/lib/api';
import { createQueryKeys } from '@/lib/query';

export const clientKeys = createQueryKeys('clients');

export function useClients(page: number) {
  return useQuery({
    queryKey: clientKeys.list({ page }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/clients', { params: { query: { page } }, signal })),
  });
}

export function useArchiveClient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(api.POST('/api/v1/clients/{id}/archive', { params: { path: { id } } })),
    onSuccess: (_data, id) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: clientKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: clientKeys.detail(id) }),
      ]),
  });
}
```

- Selalu teruskan `signal` dari `queryFn` ke client agar request dibatalkan saat query tidak
  lagi dibutuhkan (client tidak punya timeout default).
- Hook query/mutation per fitur ditaruh di folder fiturnya, bukan di `src/lib/query`.
- Prefetch dan hydration dari Server Component belum dipakai (client API hanya berjalan di
  browser).

## Query key

`createQueryKeys(feature)` membuat key berhierarki:

| Fungsi         | Key                                | Untuk                     |
| -------------- | ---------------------------------- | ------------------------- |
| `all`          | `['clients']`                      | invalidasi seluruh fitur  |
| `lists()`      | `['clients', 'list']`              | invalidasi semua daftar   |
| `list(params)` | `['clients', 'list', { page: 1 }]` | satu daftar dengan filter |
| `details()`    | `['clients', 'detail']`            | invalidasi semua detail   |
| `detail(id)`   | `['clients', 'detail', 'id-1']`    | satu record               |

- Semua parameter yang memengaruhi hasil (`page`, `limit`, filter, pencarian) wajib masuk key.
  Aturan ESLint `@tanstack/query/exhaustive-deps` memeriksanya.
- Satu factory per fitur, didefinisikan sekali dan diimpor di semua tempat; jangan menulis key
  sebagai array literal di komponen.
- Key tambahan di luar pola ini ditulis di factory fiturnya dengan prefiks `all`, mis.
  `duplicates: (wa: string) => [...clientKeys.all, 'duplicates', wa] as const`.

## Invalidasi setelah mutation

- Invalidasi di `onSuccess` mutation, dan kembalikan promise-nya agar `isPending` bertahan
  sampai data baru dimuat.
- Ubah satu record → invalidasi `detail(id)` dan `lists()`. Perubahan yang memengaruhi fitur
  lain (mis. konversi inquiry menjadi booking) → invalidasi `all` fitur yang terdampak.
- Jangan memperbarui cache secara manual (`setQueryData`) kecuali respons mutation memang berisi
  data lengkap record tersebut.

## Default

| Opsi                   | Nilai              | Alasan                                                     |
| ---------------------- | ------------------ | ---------------------------------------------------------- |
| `staleTime`            | 30 detik           | Navigasi bolak-balik tidak memicu request ulang            |
| `retry` (query)        | maks. 2 kali ulang | Hanya `NETWORK_ERROR` (termasuk timeout) dan status 5xx    |
| `retry` (mutation)     | tidak              | Mutation belum tentu idempoten                             |
| `refetchOnWindowFocus` | ya                 | Data ERP diubah banyak pengguna; dibatasi oleh `staleTime` |

Error 4xx (validasi, izin, tidak ditemukan, `RATE_LIMITED`) tidak di-retry karena hasilnya tidak
akan berubah; mengulang `RATE_LIMITED` justru memperpanjang pembatasan. Error yang bukan
`ApiError` adalah bug kode dan juga tidak di-retry.

Opsi ini boleh ditimpa per query bila ada alasannya (mis. `staleTime: Infinity` untuk data
referensi yang jarang berubah).

## Penanganan error global

`QueryCache` dan `MutationCache` memanggil `handleGlobalError` sekali per query/mutation yang
gagal, setelah semua retry habis:

| Error                               | Perilaku                                                    |
| ----------------------------------- | ----------------------------------------------------------- |
| `UNAUTHENTICATED`                   | Memanggil listener sesi berakhir (lihat bawah), tanpa toast |
| `NETWORK_ERROR`, `INVALID_RESPONSE` | Satu toast bersama, walau banyak query gagal bersamaan      |
| `ApiError` lain                     | Toast berisi `message` dan `ID permintaan: <requestId>`     |
| Bukan `ApiError` (bug kode)         | `console.error` dan toast "kesalahan yang tidak terduga"    |

Opsi per query/mutation lewat `meta` (bertipe, lihat `AppQueryMeta`):

```ts
useMutation({ mutationFn, meta: { errorToast: false } }); // form menampilkan error sendiri
useMutation({ mutationFn: login, meta: { authRedirect: false } }); // 401 = password salah
```

- `errorToast: false`: tanpa toast global. Pakai untuk form yang menampilkan `fieldErrors`
  sendiri (W-06) atau komponen yang menampilkan error inline.
- `authRedirect: false`: `UNAUTHENTICATED` diperlakukan seperti error biasa (toast), bukan sesi
  berakhir.
- Komponen tetap bisa membaca `error` dari hook untuk tampilan inline; toast global tetap muncul
  kecuali dimatikan lewat `meta`.

### Sesi berakhir

```ts
import { useOnUnauthenticated } from '@/lib/query';

useOnUnauthenticated(() => {
  router.replace('/login');
});
```

Listener dipanggil setiap kali query/mutation gagal dengan `UNAUTHENTICATED`; beberapa query
bisa gagal bersamaan, jadi callback harus idempoten. Redirect ke login dipasang di alur auth
(#9).

## Devtools

React Query Devtools tampil saat `next dev` (tombol di kanan atas). Di build production
komponennya kosong dan kodenya tidak ikut di bundle (bawaan `@tanstack/react-query-devtools`).
