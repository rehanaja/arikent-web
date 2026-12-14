import { z } from 'zod';

/**
 * Pesan validasi Zod berbahasa Indonesia untuk seluruh aplikasi: locale bawaan `id`,
 * dengan kalimat yang lebih ringkas untuk kasus yang paling sering muncul di form.
 * Pesan yang ditulis di skema (mis. `z.string().min(1, 'Nama wajib diisi')`) tetap menang.
 */
z.config({
  ...z.locales.id(),
  customError: (issue) => {
    const isBlank = issue.input === undefined || issue.input === null || issue.input === '';
    switch (issue.code) {
      case 'invalid_type':
        if (isBlank) return 'Wajib diisi';
        return issue.expected === 'number' ? 'Harus berupa angka' : undefined;
      case 'too_small':
        if (isBlank) return 'Wajib diisi';
        if (issue.origin === 'string') return `Minimal ${String(issue.minimum)} karakter`;
        if (issue.origin === 'array') return `Pilih minimal ${String(issue.minimum)}`;
        return `Minimal ${String(issue.minimum)}`;
      case 'too_big':
        if (issue.origin === 'string') return `Maksimal ${String(issue.maximum)} karakter`;
        if (issue.origin === 'array') return `Maksimal ${String(issue.maximum)} pilihan`;
        return `Maksimal ${String(issue.maximum)}`;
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
