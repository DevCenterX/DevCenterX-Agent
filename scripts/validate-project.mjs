import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const ignored = new Set(['.git', '.vercel', 'node_modules', 'dist', 'coverage']);
const syntaxFiles = [];
const jsonFiles = [];

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    if (ignored.has(entry.name)) continue;
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) await walk(absolute);
    else if (entry.isFile()) {
      if (/\.(?:js|mjs|cjs)$/.test(entry.name)) syntaxFiles.push(absolute);
      if (['vercel.json', 'package.json', 'metadata.json'].includes(entry.name)) jsonFiles.push(absolute);
    }
  }
}
await walk(root);

let failed = false;
for (const file of syntaxFiles) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    failed = true;
    process.stderr.write('\n[syntax] ' + path.relative(root, file) + '\n' + (result.stderr || result.stdout));
  }
}
for (const file of jsonFiles) {
  try { JSON.parse(await readFile(file, 'utf8')); }
  catch (error) {
    failed = true;
    process.stderr.write('\n[json] ' + path.relative(root, file) + ': ' + error.message + '\n');
  }
}
for (const file of ['lib/api-security.js','styles/design-system.css','styles/module-polish.css','api/ChatGemini.js','api/gemini.js','api/deploy.js','api/delete-project.js']) {
  try { await readFile(path.join(root, file)); }
  catch {
    failed = true;
    process.stderr.write('\n[missing] Required file not found: ' + file + '\n');
  }
}
if (failed) process.exit(1);
process.stdout.write('Project checks passed: ' + syntaxFiles.length + ' JavaScript files and ' + jsonFiles.length + ' JSON files validated.\n');
