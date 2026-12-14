# Form

Form memakai React Hook Form, validasi Zod 4, dan komponen `Field` shadcn/ui.

> Komponen `Form` shadcn (`shadcn add form`) kosong untuk style `radix-nova`; penggantinya
> `Field` (`src/components/ui/field.tsx`) bersama `Controller` React Hook Form.

## Pola dasar

Contoh lengkap: `src/app/ui-demo/demo-form.tsx` (buka `/ui-demo`).

```tsx
const schema = z.object({
  name: z.string().min(1),
  qty: z.coerce.number().int().min(1),
});

const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
  resolver: zodResolver(schema),
  defaultValues: { name: '', qty: 1 },
});
const save = useMutation({ mutationFn: createSomething, meta: { errorToast: false } });

const onSubmit = form.handleSubmit(async (values) => {
  try {
    await save.mutateAsync(values);
  } catch (error) {
    applyServerErrors(form, error);
  }
});
```

```tsx
<form noValidate onSubmit={(event) => void onSubmit(event)}>
  <FieldGroup>
    <FormInput control={form.control} name="name" label="Nama" />
    <FormInput control={form.control} name="qty" label="Jumlah" type="number" />
    <FormRootError control={form.control} />
    <SubmitButton control={form.control}>Simpan</SubmitButton>
  </FieldGroup>
</form>
```

Aturan:

- `defaultValues` **wajib memuat semua field** (termasuk opsional, mis. `''`): input tetap
  terkontrol, dan `applyServerErrors` memakai key-nya untuk mengenali nama field.
- `noValidate` pada `<form>`: validasi dan pesannya dari Zod, bukan browser.
- `await mutateAsync` di dalam `handleSubmit` agar `isSubmitting` bertahan sampai selesai;
  selama itu tombol nonaktif dan input `readOnly`.
- Nilai input selalu string. Konversi di skema (`z.coerce.number()`). Perhatikan bahwa
  `z.coerce.number()` mengubah `''` menjadi `0`; untuk angka opsional atau yang boleh `0`,
  ubah dulu `''` menjadi `undefined` dengan `z.preprocess`.

## Komponen (`src/components/common/form`)

| Komponen        | Fungsi                                                              |
| --------------- | ------------------------------------------------------------------- |
| `FormInput`     | `Input` + label, deskripsi, error; tertaut lewat `htmlFor`/`aria-*` |
| `FormRootError` | Pesan tingkat form (`root.server`)                                  |
| `SubmitButton`  | `type="submit"`, nonaktif selama submit, teks `pendingLabel`        |

Kontrol lain (select, checkbox, textarea) dibuat mengikuti pola `FormInput` saat dibutuhkan:
`Controller` → `Field` → `FieldLabel` + kontrol (`id`, `aria-invalid`, `aria-describedby`,
`ref`) + `FieldError`.

## Pemetaan error server

`applyServerErrors(form, error, { fieldMap? })` dari `@/lib/form`:

| Error                               | Tampil di                                    |
| ----------------------------------- | -------------------------------------------- |
| `VALIDATION_FAILED`                 | Bawah field (`items[0].qty` → `items.0.qty`) |
| Field server yang tidak ada di form | Error form: pesan server + `field: pesan`    |
| `CONFLICT` dengan `details.fields`  | Bawah field: "Sudah digunakan"               |
| `CONFLICT` tanpa field yang dikenal | Error form: pesan server                     |
| `ApiError` lain                     | Error form: pesan server + ID permintaan     |
| Bukan `ApiError`                    | Error form: pesan umum, `console.error`      |

Field bermasalah pertama mendapat fokus. Pakai `meta: { errorToast: false }` pada mutation
agar pesan tidak tampil dua kali. Bila nama field server berbeda dari form, petakan dengan
`fieldMap`, mis. `{ waNumber: 'phone' }`.

Catatan tentang arikent-api:

- Pesan validasi dikirim apa adanya dari server. Sebagian masih berbahasa Inggris (pesan
  bawaan class-validator); perbaikannya di arikent-api.
- `details.fields` pada `CONFLICT` berasal dari Prisma dan bisa berisi nama constraint atau
  kosong. Dalam kasus itu pesan server tampil di error form.

## Pesan validasi

`src/lib/form/zod-locale.ts` memasang locale Indonesia Zod dengan kalimat ringkas untuk kasus
umum ("Wajib diisi", "Minimal 3 karakter"). Dipasang global di browser lewat
`src/instrumentation-client.ts`. Pesan di skema tetap menang:
`z.string().min(1, 'Nama klien wajib diisi')`.

## Kontras batas field

`--input` diubah agar batas field berkontras minimal 3:1 terhadap latar (WCAG 1.4.11), di tema
terang dan gelap. `--border` (garis pemisah dekoratif) tidak diubah.
