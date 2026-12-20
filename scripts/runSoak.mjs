// Runs the soak test for the given number of minutes on any operating system.
// Usage: node scripts/runSoak.mjs 20
import { spawnSync } from 'node:child_process';

const minutes = process.argv[2] ?? '20';
const result = spawnSync('npx', ['playwright', 'test', 'e2e/soak.spec.ts', '--reporter=list'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: { ...process.env, DXH_SOAK_MINUTES: minutes },
});
process.exit(result.status ?? 1);
