// The worked example must rebuild byte for byte: same entries, same hashes.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verify, derive, ladder } from '../skills/sellfirst/scripts/lib/ledger.mjs';

const BUILD = fileURLToPath(new URL('../examples/platewise/build.mjs', import.meta.url));
const COMMITTED = fileURLToPath(new URL('../examples/platewise/sellfirst/', import.meta.url));

test('the Platewise example is reproducible', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sellfirst-example-'));
  try {
    const r = spawnSync(process.execPath, [BUILD, dir, '--quiet'], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    for (const f of ['ledger.json', 'EVIDENCE.md', 'report.html', 'badge.svg', join('pages', 'ads-page-1', 'index.html')]) {
      assert.equal(readFileSync(join(dir, f), 'utf8'), readFileSync(join(COMMITTED, f), 'utf8'), `${f} differs from the committed example`);
    }
    const doc = JSON.parse(readFileSync(join(dir, 'ledger.json'), 'utf8'));
    assert.ok(verify(doc).ok);
    const state = derive(doc);
    const lad = ladder(state);
    assert.equal(lad.validated, 'E4');
    assert.equal(state.tests['ads-page-1'].closed.verdict, 'KILL');
    assert.equal(state.tests['outreach-1'].closed.verdict, 'PASS');
    assert.equal(state.tests['presale-1'].closed.verdict, 'PASS');
    assert.equal(state.claims.length, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
