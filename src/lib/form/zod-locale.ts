// Impor namespace dan satu locale saja: `import { z } from 'zod'` atau `z.locales` membawa
// semua bahasa (~50) ke bundle browser. Pakai `import * as z from 'zod'` di kode klien.
import * as z from 'zod';
import id from 'zod/v4/locales/id.js';

import { formatDate } from '@/lib/format';

/**
 * Pesan validasi Zod berbahasa Indonesia untuk seluruh aplikasi: locale bawaan `id`,
 * dengan kalimat yang lebih ringkas untuk kasus yang paling sering muncul di form.
 * Pesan yang ditulis di skema (mis. `z.string().min(1, 'Nama wajib diisi')`) tetap menang.
 */
z.config({
  ...id(),
  customError: (issue) => {
    const isBlank = issue.input === undefined || issue.input === null || issue.input === '';
    switch (issue.code) {
      case 'invalid_type':
        if (isBlank) return 'Wajib diisi';
        return issue.expected === 'number' ? 'Harus berupa angka' : undefined;
      case 'too_small':
        if (isBlank) return 'Wajib diisi';
        return boundMessage(issue.origin, issue.minimum, issue.inclusive !== false, 'min');
      case 'too_big':
        return boundMessage(issue.origin, issue.maximum, issue.inclusive !== false, 'max');
      case 'invalid_format':
        if (isBlank) return 'Wajib diisi';
        return issue.format === 'email' ? 'Alamat email tidak valid' : undefined;
      case 'invalid_value':
        return isBlank ? 'Wajib dipilih' : undefined;
      default:
        return undefined;
    }
  },
});

/** Pesan batas minimum/maksimum; `undefined` berarti pakai pesan locale `id`. */
function boundMessage(
  origin: string,
  limit: number | bigint,
  inclusive: boolean,
  kind: 'min' | 'max',
): string | undefined {
  const value = String(limit);
  const word = kind === 'min' ? 'Minimal' : 'Maksimal';
  switch (origin) {
    case 'string':
      return `${word} ${value} karakter`;
    case 'array':
      return kind === 'min' ? `Pilih minimal ${value}` : `Maksimal ${value} pilihan`;
    case 'number':
    case 'int':
    case 'bigint':
      if (inclusive) return `${word} ${value}`;
      return `Harus ${kind === 'min' ? 'lebih' : 'kurang'} dari ${value}`;
    case 'date': {
      const date = formatDate(new Date(Number(limit)).toISOString());
      return `${kind === 'min' ? 'Paling awal' : 'Paling akhir'} ${date}`;
    }
    default:
      return undefined;
  }
}
