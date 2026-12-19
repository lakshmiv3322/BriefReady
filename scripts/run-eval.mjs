import { spawnSync } from 'node:child_process';
import process from 'node:process';

const result = spawnSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['vitest', 'run', 'tests/eval-report.test.ts', '--pool=threads', '--maxWorkers=1'],
  { stdio: 'inherit' },
);
process.exit(result.status ?? 1);
