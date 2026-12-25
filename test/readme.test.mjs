import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planSample } from '../skills/sellfirst/scripts/lib/stats.mjs';

const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

test('the sample sizes quoted in the README come from the planner', () => {
  const rows = [...readme.matchAll(/^\| (\d+)% \| (\d+)% \| (\d+) \|$/gm)];
  assert.equal(rows.length, 6);
  for (const [, kill, pass, n] of rows) {
    assert.equal(planSample(kill / 100, pass / 100, 0.05).n, Number(n), `kill ${kill}%, pass ${pass}%`);
  }
  const interviews = Number(readme.match(/you need (\d+) interviews/)[1]);
  assert.equal(planSample(0.3, 0.6, 0.05).n, interviews);
});
