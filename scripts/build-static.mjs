import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Publish only the browser-facing files; Express remains a local launch option.
const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'dist');
const publicFiles = ['index.html', 'site.css', 'site.js', 'portrait.js', 'assets'];

rmSync(output, { recursive: true, force: true });
mkdirSync(output);
for (const name of publicFiles) {
  cpSync(join(root, name), join(output, name), { recursive: true });
}

console.log('Static website ready in dist/');
