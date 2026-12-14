import 'server-only';

import { parseEnv, serverEnvSchema } from './env.schema';

/**
 * Environment khusus server, divalidasi saat modul dimuat.
 * `import 'server-only'` membuat build gagal bila file ini terimpor ke kode klien.
 */
export const serverEnv = parseEnv(serverEnvSchema, process.env);
