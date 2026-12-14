# Panduan Kontribusi — arikent-web

Alur kerja pengembangan `arikent-web`, sama dengan `arikent-api`. Berlaku juga untuk pekerjaan AI.

## Alur Kerja

Proyek dikerjakan satu orang, jadi perubahan langsung masuk ke `main` tanpa Issue dan Pull Request.

```text
Rencana singkat → Implementasi → Testing → AI Code Review → Fix & Retest → Commit & push ke main
```

| #   | Langkah                                                              | Pelaku         |
| --- | -------------------------------------------------------------------- | -------------- |
| 1   | Rencana singkat; owner diminta memutuskan hal bisnis saja            | AI / Owner     |
| 2   | Implementasi sesuai rencana                                          | AI implementer |
| 3   | Menjalankan pemeriksaan lokal (format, lint, typecheck, test, build) | AI implementer |
| 4   | Code review oleh **model AI yang berbeda** dari implementer          | AI reviewer    |
| 5   | Memperbaiki temuan review dan menjalankan ulang pemeriksaan          | AI implementer |
| 6   | Memperbarui dokumentasi terkait, commit, dan push ke `main`          | AI implementer |

## Branch

- `main` selalu dalam kondisi siap dipakai. Push hanya setelah pemeriksaan lokal lulus. CI yang
  merah diperbaiki di commit berikutnya, sebelum pekerjaan lain.
- Branch dan Pull Request dipakai bila perubahan berisiko atau ingin ditinjau dulu, juga oleh
  Dependabot. Nama branch: `<type>/<slug>`; squash merge.
- `type` yang dipakai: `feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `ci`, `perf`.

## Commit

Gunakan [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope opsional>): <ringkasan singkat>

<penjelasan opsional: apa dan mengapa>
```

Contoh: `feat(table): pagination tersimpan di URL`.

## Konvensi Kode

- [Struktur route dan fitur](docs/architecture.md), [desain dan komponen](docs/ui.md).
- `src/components/ui/` berisi komponen shadcn/ui. Perubahan manual dicatat di docs/ui.md.
- `process.env` hanya dibaca di `src/config/` dan file konfigurasi di root.
- Versi dependency dipatok persis. Jangan menambah `minimumReleaseAgeExclude`; pilih versi yang
  lebih lama.

## Pemeriksaan Sebelum Push

Jalankan secara lokal. Langkah yang sama dijalankan CI
([.github/workflows/ci.yml](.github/workflows/ci.yml)):

```sh
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test:cov   # unit dan komponen + coverage
pnpm build
pnpm test:e2e   # lihat docs/testing.md untuk browsernya
```

Bila kontrak API berubah, jalankan `pnpm api:types` dan commit `src/lib/api/schema.d.ts`. CI tidak
memeriksanya, karena `openapi.json` ada di repo privat dan CI sengaja tidak memakai secret.

## CI dan Dependabot

- Workflow **CI** berjalan di setiap Pull Request dan setiap push ke `main`: install
  (`--frozen-lockfile`), format, lint, typecheck, test + coverage, build, dan smoke Playwright.
  Job terpisah menjalankan `pnpm audit --prod` (gagal untuk advisory `high` ke atas).
- Push baru ke PR yang sama membatalkan run yang masih berjalan. Run untuk push ke `main` tidak
  pernah dibatalkan.
- Action GitHub dipin ke commit SHA.
- Dependabot membuka PR mingguan (Senin) untuk dependency npm dan GitHub Actions. Update major
  `typescript` dan `@types/node` diabaikan. `packageManager` (pnpm) dan `.nvmrc` (Node) dinaikkan
  manual.
- PR Dependabot mengikuti aturan yang sama: CI hijau dan review owner sebelum merge.

## Keamanan

- Jangan pernah meng-commit `.env*` berisi nilai nyata atau rahasia apa pun.
- `.env.example` hanya berisi placeholder.
- Repo ini publik: jangan memasukkan data klien, vendor, atau keuangan ke kode, test, atau
  screenshot.
