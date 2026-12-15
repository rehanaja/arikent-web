import type { FieldPath, FieldValues, UseFormReturn } from 'react-hook-form';

import { ErrorCode, type FieldError, isApiError } from '@/lib/api';

/** Nama error tingkat form untuk pesan dari server; dibersihkan otomatis saat submit ulang. */
export const SERVER_ERROR = 'root.server';

const UNEXPECTED_MESSAGE = 'Terjadi kesalahan yang tidak terduga. Coba lagi.';
const CONFLICT_FIELD_MESSAGE = 'Sudah digunakan';

export interface ApplyServerErrorsOptions<TValues extends FieldValues> {
  /** Untuk field server yang namanya berbeda di form, mis. `{ waNumber: 'phone' }`. */
  fieldMap?: Partial<Record<string, FieldPath<TValues>>>;
  /** Sembunyikan ID permintaan, mis. di halaman masuk. */
  hideRequestId?: boolean;
}

/** `items[0].qty` (format arikent-api) → `items.0.qty` (format React Hook Form). */
export function toFormPath(serverPath: string): string {
  return serverPath.replace(/\[(\d+)\]/g, '.$1');
}

/**
 * Field bisa menampilkan error hanya bila ada input yang terpasang (`Controller`/`register`).
 * Nilai yang hanya ada di `defaultValues` (mis. `items` atau `address` sebagai keseluruhan,
 * atau field di bagian form yang tidak dirender) tidak punya tempat untuk pesan.
 * `control._fields` adalah registry internal React Hook Form; tidak ada API publiknya.
 */
function isRendered(fields: unknown, path: string): boolean {
  let node = fields;
  for (const segment of path.split('.')) {
    if (typeof node !== 'object' || node === null || !Object.hasOwn(node, segment)) return false;
    node = (node as Record<string, unknown>)[segment];
  }
  if (typeof node !== 'object' || node === null || !('_f' in node)) return false;
  const registration = node._f;
  return (
    typeof registration === 'object' &&
    registration !== null &&
    !('mount' in registration && registration.mount === false)
  );
}

function fieldMessage({ constraints }: FieldError): string {
  return Object.values(constraints).join('. ');
}

/**
 * Menampilkan error dari API di form. Tidak ada error yang hilang:
 *
 * - `VALIDATION_FAILED` → pesan di bawah field; field tanpa input terpasang masuk error root;
 * - `CONFLICT` dengan `details.fields` → pesan pada field terkait;
 * - selain itu (dan `CONFLICT` tanpa field yang dikenal) → error root berisi pesan server
 *   dan ID permintaan.
 *
 * Pakai bersama `meta: { errorToast: false }` pada mutation agar tidak tampil dua kali.
 * Panggil selagi form terpasang: hanya input yang sedang dirender yang bisa menerima pesan.
 */
export function applyServerErrors<TValues extends FieldValues, TContext, TOutput>(
  form: UseFormReturn<TValues, TContext, TOutput>,
  error: unknown,
  options: ApplyServerErrorsOptions<TValues> = {},
): void {
  if (!isApiError(error)) {
    console.error(error);
    form.setError(SERVER_ERROR, { type: 'server', message: UNEXPECTED_MESSAGE });
    return;
  }

  const { fieldMap = {}, hideRequestId = false } = options;
  const toKnownField = (serverField: string): FieldPath<TValues> | null => {
    // hasOwn: nama field server seperti `constructor` tidak boleh mengambil properti prototipe.
    const mapped = Object.hasOwn(fieldMap, serverField) ? fieldMap[serverField] : undefined;
    const path = mapped ?? toFormPath(serverField);
    return isRendered(form.control._fields, path) ? (path as FieldPath<TValues>) : null;
  };

  let applied = 0;
  const setFieldError = (field: FieldPath<TValues>, message: string): void => {
    // Fokus ke field bermasalah pertama.
    form.setError(field, { type: 'server', message }, { shouldFocus: applied === 0 });
    applied += 1;
  };
  const unmatched: string[] = [];

  if (error.code === ErrorCode.VALIDATION_FAILED) {
    for (const fieldError of error.fieldErrors) {
      const field = toKnownField(fieldError.field);
      if (field) setFieldError(field, fieldMessage(fieldError));
      else unmatched.push(`${fieldError.field}: ${fieldMessage(fieldError)}`);
    }
    if (applied > 0 && unmatched.length === 0) return;
  } else if (error.code === ErrorCode.CONFLICT) {
    for (const name of conflictFields(error.details)) {
      const field = toKnownField(name);
      if (field) setFieldError(field, CONFLICT_FIELD_MESSAGE);
    }
    if (applied > 0) return;
  }

  const parts = [error.message, ...unmatched];
  if (error.requestId && !hideRequestId) parts.push(`ID permintaan: ${error.requestId}`);
  form.setError(SERVER_ERROR, { type: 'server', message: parts.join('\n') });
}

function conflictFields(details: unknown): string[] {
  if (typeof details !== 'object' || details === null || !('fields' in details)) return [];
  const { fields } = details;
  return Array.isArray(fields) ? fields.filter((f): f is string => typeof f === 'string') : [];
}
