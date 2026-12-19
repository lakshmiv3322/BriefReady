import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

function sourceFiles(directory: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== 'dist') files.push(...sourceFiles(path));
    } else if (/\.(ts|tsx|js|mjs|jsx)$/.test(entry.name)) {
      files.push(path);
    }
  }
  return files;
}

describe('source security invariants', () => {
  it('contains no stored request APIs or unsafe HTML APIs', () => {
    const root = process.cwd();
    for (const directory of ['src', 'server', 'api']) {
      for (const file of sourceFiles(join(root, directory))) {
        const content = readFileSync(file, 'utf8');
        expect(content).not.toMatch(/dangerouslySetInnerHTML|localStorage|sessionStorage|document\.cookie|console\.log|console\.debug/);
      }
    }
  });

  it('contains no TODO, FIXME, or unsafe any markers in shipped source', () => {
    const root = process.cwd();
    for (const directory of ['src', 'server', 'api']) {
      for (const file of sourceFiles(join(root, directory))) {
        const content = readFileSync(file, 'utf8');
        expect(content).not.toMatch(/\b(?:TODO|FIXME)\b/);
        expect(content).not.toMatch(/\bany\b/);
      }
    }
  });
});
