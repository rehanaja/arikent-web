// Tiruan arikent-api untuk smoke test: hanya health check. Dijalankan langsung oleh Node.
import { createServer } from 'node:http';

const port = Number(process.argv[2] ?? '3101');

createServer((request, response) => {
  const ready = request.url === '/api/health/ready';
  if (!ready && request.url !== '/api/health') {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { 'content-type': 'application/json' });
  response.end(
    JSON.stringify({
      status: 'ok',
      details: ready ? { database: { status: 'up' } } : {},
      version: '1.0.0-mock',
    }),
  );
}).listen(port, '127.0.0.1');
