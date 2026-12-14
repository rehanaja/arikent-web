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

const USAGE = 'Pemakaian: pnpm api:types [--git <ref> | <path ke openapi.json>]';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const apiRepo = resolve(root, '../arikent-api');
const output = resolve(root, 'src/lib/api/schema.d.ts');

function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

function git(...args) {
  try {
    return execFileSync('git', ['-C', apiRepo, ...args], {
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (error) {
    const stderr = error instanceof Error && 'stderr' in error ? String(error.stderr).trim() : '';
    fail(`git ${args.join(' ')} gagal di ${apiRepo}${stderr ? `: ${stderr}` : ''}`);
  }
}

const args = process.argv.slice(2).filter((arg) => arg !== '--');
let source;
let raw;
if (args[0] === '--git') {
  const ref = args[1];
  if (!ref || ref.startsWith('-') || args.length > 2) fail(USAGE);
  // Ref di-resolve ke SHA agar header mencatat versi kontrak yang tepat.
  const sha = git('rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`).trim();
  raw = git('show', `${sha}:openapi.json`);
  source = `arikent-api ${ref} (${sha.slice(0, 7)}):openapi.json`;
} else {
  if (args.length > 1 || args[0]?.startsWith('-')) fail(USAGE);
  const file = resolve(root, args[0] ?? '../arikent-api/openapi.json');
  try {
    raw = readFileSync(file, 'utf8');
  } catch (error) {
    fail(`Tidak bisa membaca ${file}: ${error instanceof Error ? error.message : String(error)}`);
  }
  source = args[0] ? file : 'arikent-api working tree:openapi.json';
}

let spec;
try {
  spec = JSON.parse(raw);
} catch (error) {
  fail(`openapi.json bukan JSON valid: ${error instanceof Error ? error.message : String(error)}`);
}

const ast = await openapiTS(spec);
const header = `// Sumber: ${source}. Buat ulang dengan \`pnpm api:types\`.\n\n`;
writeFileSync(output, COMMENT_HEADER + header + astToString(ast));
console.log(`✓ ${output} dibuat dari ${source}`);
