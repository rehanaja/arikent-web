import type { StatusTone } from '@/components/common/status-badge';

import type { Health } from './api';

export interface StatusView {
  tone: StatusTone;
  label: string;
}

interface CheckResult {
  data: Health | undefined;
  isError: boolean;
}

const CHECKING: StatusView = { tone: 'neutral', label: 'Memeriksa…' };

export function apiStatus({ data, isError }: CheckResult): StatusView {
  // Kegagalan terbaru mengalahkan data lama yang masih disimpan TanStack Query.
  if (isError) return { tone: 'error', label: 'Tidak terjangkau' };
  if (!data) return CHECKING;
  return data.status === 'ok'
    ? { tone: 'success', label: 'Aktif' }
    : { tone: 'error', label: 'Tidak sehat' };
}

/** `details.database.status` dari indikator Terminus. */
function databaseState(details: Health['details']): unknown {
  const database = details.database;
  return typeof database === 'object' && database !== null && 'status' in database
    ? database.status
    : undefined;
}

export function databaseStatus({ data, isError }: CheckResult): StatusView {
  if (isError) return { tone: 'neutral', label: 'Tidak diketahui' };
  if (!data) return CHECKING;
  return databaseState(data.details) === 'up'
    ? { tone: 'success', label: 'Terhubung' }
    : { tone: 'error', label: 'Tidak terhubung' };
}
