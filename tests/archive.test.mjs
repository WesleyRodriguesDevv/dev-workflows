import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../plugins/review/skills/review-project/scripts/archive.mjs', import.meta.url));
const integration = {
  id: 'integration', name: 'Integration tests', criterion: 'All integration tests pass',
  priority: 'normal', required: true,
};
const performance = {
  id: 'performance', name: 'Performance', criterion: 'Latency p95 rises by at most 10%',
  priority: 'high', required: false,
};

function fixture(context) {
  const temporaryRoot = realpathSync(tmpdir());
  const directory = mkdtempSync(join(temporaryRoot, 'dev-workflows-archive-'));
  const projectRoot = join(directory, 'sample-project');
  mkdirSync(projectRoot);
  context.after(() => {
    assert.equal(dirname(directory), temporaryRoot);
    rmSync(directory, { recursive: true, force: true });
  });

  function run(command, data = {}, ok = true) {
    const result = spawnSync(process.execPath, [script, command], {
      input: JSON.stringify({ projectRoot, ...data }),
      encoding: 'utf8',
      env: { ...process.env, DEV_WORKFLOWS_ARCHIVE_DIR: join(directory, 'history') },
    });
    assert.equal(result.status, ok ? 0 : 1, result.stderr);
    return ok ? JSON.parse(result.stdout) : result.stderr;
  }

  const plan = {
    target: 'PR #42',
    commit: 'a'.repeat(40),
    base: 'b'.repeat(40),
    approval: 'manual',
    checks: [integration, performance],
  };
  return { run, plan, directory };
}

test('archives the assessment before approval and updates the same report after a decision', (context) => {
  const { run, plan } = fixture(context);
  const started = run('start', plan);
  const select = { reviewId: started.reviewId };
  assert.match(readFileSync(started.report, 'utf8'), /In progress/u);
  const integrationResult = {
    ...select, checkId: 'integration', status: 'passed', summary: '12 tests passed',
    evidence: ['npm run test:integration'],
  };
  assert.match(run('record', { ...integrationResult, evidence: [] }, false), /evidence/u);
  run('record', integrationResult);
  run('record', integrationResult);
  run('record', {
    ...select, checkId: 'performance', status: 'failed', summary: 'Regression of 13%',
    evidence: ['p95 increased from 100 ms to 113 ms'],
  });
  const closed = run('close', select);
  assert.equal(closed.closure.assessment, 'approved');
  assert.equal(closed.status, 'awaiting-decision');
  assert.match(readFileSync(closed.report, 'utf8'), /Regression of 13%/u);
  assert.match(run('record', integrationResult, false), /closed/u);
  assert.deepEqual(run('close', select).closure, closed.closure);

  const decision = { ...select, decision: 'approved', note: 'Reviewed the advisory benchmark' };
  const approved = run('decide', decision);
  assert.equal(approved.status, 'approved');
  assert.equal(approved.report, started.report);
  assert.deepEqual(run('decide', decision).decision, approved.decision);
  assert.match(run('decide', { ...decision, decision: 'rejected' }, false), /already exists/u);
  assert.match(readFileSync(approved.report, 'utf8'), /Human decision/u);
  assert.equal(run('list')[0].status, 'approved');

  unlinkSync(approved.report);
  assert.equal(run('show', select).status, 'approved');
  assert.match(readFileSync(approved.report, 'utf8'), /Reviewed the advisory benchmark/u);
});

test('archives pending, rejected, and cancelled runs as separate records', (context) => {
  const { run, plan } = fixture(context);
  const requiredChecks = [integration, { ...performance, required: true }];
  const start = () => run('start', { ...plan, approval: 'automatic', checks: requiredChecks });

  const pending = start();
  run('record', {
    reviewId: pending.reviewId, checkId: 'performance', status: 'unavailable',
    summary: 'The baseline could not be measured.',
  });
  assert.equal(run('close', { reviewId: pending.reviewId }).status, 'pending');
  assert.match(readFileSync(pending.report, 'utf8'), /The baseline could not be measured/u);

  const rejected = start();
  run('record', {
    reviewId: rejected.reviewId, checkId: 'integration', status: 'failed',
    summary: 'The checkout test failed.', evidence: ['Integration suite exited with status 1'],
  });
  assert.equal(run('close', { reviewId: rejected.reviewId }).status, 'rejected');

  const cancelled = start();
  const selection = { reviewId: cancelled.reviewId };
  assert.equal(run('close', { ...selection, outcome: 'cancelled', note: 'Stopped by the user' }).status, 'cancelled');
  assert.match(readFileSync(cancelled.report, 'utf8'), /Stopped by the user/u);
  assert.match(run('decide', { ...selection, decision: 'approved' }, false), /cannot accept/u);
  assert.equal(new Set(run('list').map(({ report }) => report)).size, 3);
});

test('scopes the archive to the project and validates paths before writing', (context) => {
  const { run, plan, directory } = fixture(context);
  const otherRoot = join(directory, 'another-clone', 'sample-project');
  mkdirSync(otherRoot, { recursive: true });
  const initial = run('start', plan);

  assert.deepEqual(run('list', { projectRoot: otherRoot }), []);
  assert.match(run('show', { projectRoot: otherRoot, reviewId: initial.reviewId }, false), /not found/u);
  assert.match(run('start', { ...plan, checks: [{ ...integration, id: '../../outside' }] }, false), /Check IDs/u);
  assert.match(run('start', { ...plan, checks: [integration, integration] }, false), /unique/u);
  assert.equal(run('list').length, 1);
});

test('preserves required gates when the final decision is manual', (context) => {
  const { run, plan } = fixture(context);
  const review = run('start', plan);
  const selection = { reviewId: review.reviewId };
  const closed = run('close', selection);
  assert.equal(closed.closure.assessment, 'pending');
  assert.equal(closed.status, 'awaiting-decision');
  assert.match(run('decide', { ...selection, decision: 'approved' }, false), /approved assessment/u);
  assert.equal(run('decide', { ...selection, decision: 'rejected' }).status, 'rejected');
});
