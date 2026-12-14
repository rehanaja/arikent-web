import * as z from 'zod';

import type { Option } from '@/components/common/filters';

/** Pilihan dari server menurut teks pencarian. */
export interface LookupSource {
  /** Awalan query key, mis. `clientKeys.lists()`. */
  key: readonly unknown[];
  load: (search: string, signal: AbortSignal) => Promise<Option[]>;
}

interface Base {
  name: string;
  label: string;
  description?: string;
  required?: boolean;
}

export type FieldSpec = Base &
  (
    | {
        kind: 'text' | 'email' | 'tel' | 'password' | 'textarea' | 'time' | 'datetime' | 'date';
        min?: number;
        max?: number;
      }
    | { kind: 'money' | 'integer' | 'decimal'; min?: number; max?: number }
    | { kind: 'select'; options: Option[] }
    | { kind: 'multiselect'; options: Option[] }
    | { kind: 'checkbox' }
    /** Baris berulang; `required` berarti minimal satu baris. */
    | { kind: 'list'; fields: FieldSpec[]; addLabel: string; rowLabel: string }
    | { kind: 'file'; accept: string }
    | {
        kind: 'lookup';
        source: LookupSource;
        /** Label nilai awal, ditampilkan sebelum ada pencarian. */
        initialLabel?: string | undefined;
      }
  );

export type RawValue = string | boolean | string[] | RawValues[] | File | null;
// Alias `Record` tidak bisa merujuk dirinya sendiri.
// eslint-disable-next-line @typescript-eslint/consistent-indexed-object-style
export interface RawValues {
  [name: string]: RawValue;
}

/** Nilai awal tiap field; `initial` menimpanya (angka dan `null` diterima). */
export function defaultValues(
  fields: FieldSpec[],
  initial: Record<string, RawValue | number | undefined> = {},
): RawValues {
  return Object.fromEntries(
    fields.map((field) => {
      const value = initial[field.name];
      if (field.kind === 'checkbox') return [field.name, value === true];
      if (field.kind === 'multiselect') return [field.name, Array.isArray(value) ? value : []];
      if (field.kind === 'list') {
        const rows = Array.isArray(value) ? (value as RawValues[]) : [];
        return [
          field.name,
          rows.length === 0 && field.required ? [defaultValues(field.fields)] : rows,
        ];
      }
      if (field.kind === 'file') return [field.name, null];
      return [field.name, typeof value === 'number' ? String(value) : (value ?? '')];
    }),
  );
}

const DIGITS = /^\d+$/;
const DECIMAL = /^\d+([.]\d{1,2})?$/;

function fieldSchema(field: FieldSpec): z.ZodType {
  const required = field.required === true;
  switch (field.kind) {
    case 'checkbox':
      return z.boolean();
    case 'multiselect':
      return required ? z.array(z.string()).min(1) : z.array(z.string());
    case 'list': {
      const rows = z.array(fieldsSchema(field.fields));
      return required ? rows.min(1, 'Tambahkan minimal satu') : rows;
    }
    case 'decimal':
      return z.string().superRefine((value, ctx) => {
        const text = value.trim().replace(',', '.');
        let message: string | null = null;
        if (!text) message = required ? 'Wajib diisi' : null;
        else if (!DECIMAL.test(text) || Number(text) <= 0)
          message = 'Isi angka lebih dari nol, paling banyak dua desimal';
        if (message) ctx.addIssue({ code: 'custom', message });
      });
    case 'file':
      return required ? z.instanceof(File, { error: 'Pilih berkas' }) : z.any();
    case 'money':
    case 'integer':
      return z.string().superRefine((value, ctx) => {
        const text = value.trim();
        let message: string | null = null;
        if (!text) message = required ? 'Wajib diisi' : null;
        else if (!DIGITS.test(text)) message = 'Isi angka bulat tanpa titik';
        else if (field.min !== undefined && Number(text) < field.min)
          message = `Minimal ${String(field.min)}`;
        else if (field.max !== undefined && Number(text) > field.max)
          message = `Maksimal ${String(field.max)}`;
        if (message) ctx.addIssue({ code: 'custom', message });
      });
    case 'select':
    case 'lookup':
      return required ? z.string().min(1, 'Wajib dipilih') : z.string();
    default:
      return z.string().superRefine((value, ctx) => {
        const text = value.trim();
        let message: string | null = null;
        if (!text) message = required ? 'Wajib diisi' : null;
        else if (field.min !== undefined && text.length < field.min)
          message = `Minimal ${String(field.min)} karakter`;
        else if (field.max !== undefined && text.length > field.max)
          message = `Maksimal ${String(field.max)} karakter`;
        else if (field.kind === 'email' && !z.email().safeParse(text).success)
          message = 'Alamat email tidak valid';
        else if (field.kind === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(text))
          message = 'Isi tanggal lengkap';
        if (message) ctx.addIssue({ code: 'custom', message });
      });
  }
}

export function fieldsSchema(fields: FieldSpec[]) {
  const shape = Object.fromEntries(fields.map((field) => [field.name, fieldSchema(field)]));
  // Kunci dan tipe nilai mengikuti `defaultValues`, yang tidak bisa diturunkan dari daftar field.
  return z.object(shape) as unknown as z.ZodType<RawValues, RawValues>;
}

export const TIMEZONE_OFFSETS = {
  'Asia/Jakarta': 7,
  'Asia/Makassar': 8,
  'Asia/Jayapura': 9,
} as const;
export type Timezone = keyof typeof TIMEZONE_OFFSETS;

const offsetOf = (timezone: string) =>
  timezone in TIMEZONE_OFFSETS ? TIMEZONE_OFFSETS[timezone as Timezone] : 7;

/** `YYYY-MM-DDTHH:mm` dari input lokal dibaca pada zona acara (zona Indonesia tanpa DST). */
export const zonedIso = (local: string, timezone = 'Asia/Jakarta') =>
  `${local}:00+0${String(offsetOf(timezone))}:00`;

/** Kebalikan `zonedIso`, untuk mengisi input `datetime-local`. */
export function zonedLocal(iso: string | null | undefined, timezone = 'Asia/Jakarta'): string {
  if (!iso) return '';
  return new Date(Date.parse(iso) + offsetOf(timezone) * 3_600_000).toISOString().slice(0, 16);
}

/** Pembacaan bertipe atas nilai form yang sudah tervalidasi. */
export class FormValues {
  constructor(private readonly raw: RawValues) {}

  /** Teks yang sudah dipangkas; string kosong bila tidak diisi. */
  text(name: string): string {
    const value = this.raw[name];
    return typeof value === 'string' ? value.trim() : '';
  }

  /** `null` bila kosong: untuk kolom yang boleh dikosongkan. */
  optional(name: string): string | null {
    return this.text(name) || null;
  }

  /** `undefined` bila kosong: untuk properti yang lebih baik tidak dikirim. */
  maybe(name: string): string | undefined {
    return this.text(name) || undefined;
  }

  number(name: string): number {
    return Number(this.text(name));
  }

  optionalNumber(name: string): number | null {
    return this.text(name) ? this.number(name) : null;
  }

  maybeNumber(name: string): number | undefined {
    return this.text(name) ? this.number(name) : undefined;
  }

  flag(name: string): boolean {
    return this.raw[name] === true;
  }

  list(name: string): string[] {
    const value = this.raw[name];
    return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];
  }

  /** Isi field `list`, satu pembaca per baris. */
  rows(name: string): FormValues[] {
    const value = this.raw[name];
    if (!Array.isArray(value)) return [];
    return value.flatMap((item) => (typeof item === 'string' ? [] : [new FormValues(item)]));
  }

  decimal(name: string): number {
    return Number(this.text(name).replace(',', '.'));
  }

  hasFile(name: string): boolean {
    return this.raw[name] instanceof File;
  }

  file(name: string): File {
    const value = this.raw[name];
    if (!(value instanceof File)) throw new Error(`Berkas ${name} belum dipilih`);
    return value;
  }

  /** ISO 8601 dari input `datetime-local`; `undefined` bila kosong. */
  dateTime(name: string, timezone?: string): string | undefined {
    const value = this.text(name);
    return value ? zonedIso(value, timezone) : undefined;
  }
}
