import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const files = [
  path.join(root, 'README.md'),
  path.join(root, 'docs', 'ARCHITECTURE.md'),
  path.join(root, 'docs', 'TESTING.md'),
  path.join(root, 'docs', 'DEPLOY.md'),
  path.join(root, 'docs', 'EVALUATION.md'),
  path.join(root, 'docs', 'ROADMAP.md'),
  path.join(root, 'docs', 'ROUND3_SUBMISSION.md'),
];

let failures = 0;
for (const file of files) {
  if (!fs.existsSync(file)) {
    console.error(`Missing required document: ${path.relative(root, file)}`);
    failures += 1;
    continue;
  }
  const text = fs.readFileSync(file, 'utf8');
  const links = [...text.matchAll(/!?\[[^\]]*\]\(([^)#]+)(?:#[^)]+)?\)/g)];
  for (const match of links) {
    const target = match[1];
    if (/^(?:https?:|mailto:)/iu.test(target)) continue;
    const decoded = decodeURIComponent(target.replace(/^\.\//, '').replace(/^\//, ''));
    const resolved = path.resolve(path.dirname(file), decoded);
    if (!fs.existsSync(resolved)) {
      console.error(`Broken link in ${path.relative(root, file)}: ${target}`);
      failures += 1;
    }
  }
}

if (failures > 0) process.exit(1);
process.stdout.write(`Documentation link check passed: ${files.length} required documents scanned.\n`);
