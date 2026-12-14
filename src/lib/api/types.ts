import type { components } from './schema';

/** Skema komponen OpenAPI arikent-api, mis. `ApiSchema<'ClientDto'>`. */
export type ApiSchema<K extends keyof components['schemas']> = components['schemas'][K];

/** Kode error stabil dari arikent-api (`ErrorResponse.code`). */
export type ServerErrorCode = ApiSchema<'ErrorCode'>;

/** Kesalahan validasi satu field (`VALIDATION_FAILED`). */
export type FieldError = ApiSchema<'FieldErrorDto'>;

/** Bentuk body semua respons error arikent-api (lihat arikent-api/docs/api-conventions.md). */
export type ErrorResponse = ApiSchema<'ErrorResponseDto'>;

/** Metadata halaman pada respons daftar. */
export type PaginationMeta = ApiSchema<'PaginationMetaDto'>;

/** Bentuk generik respons daftar: `{ items, meta }`. */
export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

/** Batas pagination, sama dengan arikent-api (`src/common/dto/pagination.dto.ts`). */
export const PAGINATION = {
  defaultPage: 1,
  defaultLimit: 20,
  maxLimit: 100,
  maxPage: 1_000_000,
} as const;
