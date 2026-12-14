/** Konversi antara teks `DD / MM / YYYY` di input dan tanggal kalender `YYYY-MM-DD`. */

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const TYPED = /^\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{4})\s*$/;

const pad = (value: number) => String(value).padStart(2, '0');

export function toIsoDate(date: Date): string {
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** `undefined` bila bukan tanggal yang ada (mis. 31 Februari). */
export function fromIsoDate(value: string): Date | undefined {
  const match = ISO.exec(value);
  if (!match) return undefined;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return toIsoDate(date) === value ? date : undefined;
}

export function typedToIsoDate(text: string): string | undefined {
  const match = TYPED.exec(text);
  if (!match) return undefined;
  const iso = `${match[3] ?? ''}-${pad(Number(match[2]))}-${pad(Number(match[1]))}`;
  return fromIsoDate(iso) ? iso : undefined;
}

export function toDisplayDate(value: string): string {
  const match = ISO.exec(value);
  return match ? `${match[3] ?? ''} / ${match[2] ?? ''} / ${match[1] ?? ''}` : value;
}
