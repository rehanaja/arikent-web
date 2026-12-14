// Jawaban "sehat" bersama. Skenario gagal ditambahkan per test lewat `server.use()`.
import { http, HttpResponse } from 'msw';

export const healthy = {
  status: 'ok',
  details: { database: { status: 'up' } },
  version: '1.0.0',
} as const;

export const handlers = [
  http.get('*/api/health', () => HttpResponse.json({ ...healthy, details: {} })),
  http.get('*/api/health/ready', () => HttpResponse.json(healthy)),
];

/** Body `ErrorResponse` arikent-api. */
export function errorBody(status: number, code: string, message: string) {
  return HttpResponse.json(
    {
      statusCode: status,
      code,
      message,
      details: null,
      requestId: 'req-test',
      timestamp: '2026-12-14T00:00:00.000Z',
      path: '/api/test',
    },
    { status },
  );
}
