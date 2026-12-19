import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import process from 'node:process';

const distDirectory = resolve(process.cwd(), 'dist');
const forbiddenReferences = [
  { label: 'AI_API_KEY', matches: (contents) => contents.includes('AI_API_KEY') },
  { label: 'sk- secret prefix', matches: (contents) => /(?:^|[^A-Za-z0-9])sk-/.test(contents) },
  { label: 'AIza secret prefix', matches: (contents) => /(?:^|[^A-Za-z0-9])AIza[A-Za-z0-9_-]{20,}/.test(contents) },
  { label: '.env reference', matches: (contents) => contents.includes('.env') },
];

async function listFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const entryPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listFiles(entryPath)));
    } else if (entry.isFile()) {
      files.push(entryPath);
    }
  }

  return files;
}

async function verifyBuild() {
  try {
    const files = await listFiles(distDirectory);
    if (files.length === 0) {
      throw new Error('dist/ contains no files; run the production build first.');
    }

    const violations = [];
    for (const file of files) {
      const fileName = relative(distDirectory, file);
      const contents = await readFile(file, 'utf8');
      for (const forbiddenReference of forbiddenReferences) {
        if (forbiddenReference.matches(`${fileName}\n${contents}`)) {
          violations.push(`${fileName}: contains a forbidden ${forbiddenReference.label}`);
        }
      }
    }

    if (violations.length > 0) {
      process.stderr.write(`Build verification failed:\n${violations.join('\n')}\n`);
      process.exitCode = 1;
      return;
    }

    process.stdout.write(
      `Build verification passed: scanned ${files.length} files in dist/; no forbidden strings found.\n`,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Build verification failed: ${message}\n`);
    process.exitCode = 1;
  }
}

await verifyBuild();
