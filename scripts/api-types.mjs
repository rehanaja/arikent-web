// Membuat src/lib/api/schema.d.ts dari kontrak OpenAPI arikent-api.
//
//   pnpm api:types                     # dari ../arikent-api/openapi.json (working tree)
//   pnpm api:types --git origin/main   # dari openapi.json yang sudah di-commit pada ref tsb.
//   pnpm api:types path/ke/openapi.json
//
// Memakai API programatik openapi-typescript (bukan CLI) karena CLI salah meng-encode
// path yang mengandung spasi.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import openapiTS, { astToString, COMMENT_HEADER } from 'openapi-typescript';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const apiRepo = resolve(root, '../arikent-api');
const output = resolve(root, 'src/lib/api/schema.d.ts');

const args = process.argv.slice(2).filter((arg) => arg !== '--');
let label;
let raw;
if (args[0] === '--git') {
  const ref = args[1];
  if (!ref) {
    console.error('Pemakaian: pnpm api:types --git <ref>, mis. origin/main');
    process.exit(1);
  }
  label = `arikent-api@${ref}:openapi.json`;
  raw = execFileSync('git', ['-C', apiRepo, 'show', `${ref}:openapi.json`], {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
} else {
  const source = resolve(root, args[0] ?? '../arikent-api/openapi.json');
  label = source;
  raw = readFileSync(source, 'utf8');
}

const spec = JSON.parse(raw);
const ast = await openapiTS(spec);
const sourceNote = `// Sumber: ${args[0] === '--git' ? label : 'openapi.json'} (info.version ${spec.info?.version ?? '?'}). Buat ulang dengan \`pnpm api:types\`.\n\n`;
writeFileSync(output, COMMENT_HEADER + sourceNote + astToString(ast));
console.log(`✓ ${output} dibuat dari ${label}`);
