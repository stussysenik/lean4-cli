// Resolves the installed package version from package.json at runtime. Works
// whether run from source (ts/) or installed globally (node_modules/lean4-cli/
// dist/cli.mjs → ../package.json). Falls back to "dev" if unresolved so the
// flag never crashes the binary.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';

export function getVersion(): string {
  try {
    // dist/cli.mjs → package root. Two hops: dist/ → root.
    const here = dirname(fileURLToPath(import.meta.url));
    const pkgPath = resolve(here, '..', 'package.json');
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as { version?: string };
    return pkg.version ?? 'dev';
  } catch {
    return 'dev';
  }
}
