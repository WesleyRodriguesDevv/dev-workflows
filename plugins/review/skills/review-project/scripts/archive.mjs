import { createHash, randomUUID } from 'node:crypto';
import {
  existsSync, linkSync, mkdirSync, readFileSync, readdirSync, realpathSync,
  renameSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, resolve } from 'node:path';

const identifier = /^[a-z][a-z0-9-]{0,63}$/;
const reviewIdentifier = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const labels = {
  running: 'In progress',
  'awaiting-decision': 'Awaiting human decision',
  approved: 'Approved',
  rejected: 'Rejected',
  pending: 'Pending evidence',
  cancelled: 'Cancelled',
  passed: 'Passed',
  failed: 'Failed',
  unavailable: 'Unavailable',
  'not-run': 'Not run',
};

function sentence(value, field) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${field} must be a non-empty string.`);
  return value.trim();
}

function option(value, field, options) {
  if (!options.includes(value)) throw new Error(`${field} must be one of: ${options.join(', ')}.`);
  return value;
}

function checkId(value) {
  if (typeof value !== 'string' || !identifier.test(value)) {
    throw new Error('Check IDs must use lowercase letters, digits, and hyphens.');
  }
  return value;
}

function timestamp() {
  return new Date().toISOString();
}

function project(root) {
  if (typeof root !== 'string' || !isAbsolute(root)) throw new Error('projectRoot must be an absolute path.');
  const location = realpathSync(root);
  if (!statSync(location).isDirectory()) throw new Error('projectRoot must be a directory.');
  const identity = process.platform === 'win32' ? location.toLowerCase() : location;
  const key = createHash('sha256').update(identity).digest('hex').slice(0, 16);
  const name = basename(identity).replace(/[^a-z0-9._-]/gi, '-').slice(0, 48) || 'project';
  const archive = resolve(process.env.DEV_WORKFLOWS_ARCHIVE_DIR || join(homedir(), '.dev-workflows', 'reviews'));
  return { location, directory: join(archive, `${name}-${key}`) };
}

function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

function readOptional(file) {
  try {
    return readJson(file);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

function publish(file, content, replace = false) {
  const temporary = join(dirname(file), `.${randomUUID()}.tmp`);
  writeFileSync(temporary, content, { encoding: 'utf8', flag: 'wx' });
  try {
    if (replace) renameSync(temporary, file);
    else linkSync(temporary, file);
  } finally {
    rmSync(temporary, { force: true });
  }
}

function writeEvent(file, payload) {
  try {
    publish(file, `${JSON.stringify({ ...payload, at: timestamp() }, null, 2)}\n`);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    const { at: _date, ...previous } = readJson(file);
    if (JSON.stringify(previous) !== JSON.stringify(payload)) {
      throw new Error(`An event already exists in ${basename(file)}. Consult the review before retrying.`);
    }
  }
}

function reviewPath(paths, id) {
  if (typeof id !== 'string' || !reviewIdentifier.test(id)) throw new Error('reviewId must be a review UUID.');
  const directory = join(paths.directory, id);
  if (!existsSync(join(directory, 'plan.json'))) throw new Error('Review not found for this project.');
  return directory;
}

function readResults(directory, plan) {
  return Object.fromEntries(plan.checks.map(({ id }) => [id, readOptional(join(directory, `check-${id}.json`))]));
}

function readReview(directory) {
  const plan = readJson(join(directory, 'plan.json'));
  const closure = readOptional(join(directory, 'closure.json'));
  const decision = readOptional(join(directory, 'decision.json'));
  const results = closure?.results ?? readResults(directory, plan);
  const status = closure?.assessment ?? 'running';
  const finalStatus = decision?.decision
    ?? (closure && status !== 'cancelled' && plan.approval === 'manual' ? 'awaiting-decision' : status);
  return { ...plan, closure, decision, results, status: finalStatus, report: join(directory, 'report.md') };
}

function display(value) {
  return String(value).replace(/\s+/gu, ' ').replace(/[&<>`*_[\]\\]/gu, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;',
  })[character] ?? `\\${character}`);
}

function reportMarkdown(review) {
  const lines = [
    '# Code review',
    '',
    `- **Review ID** ${review.reviewId}`,
    `- **Project** ${display(review.projectRoot)}`,
    `- **Target** ${display(review.target)}`,
    `- **Commit** ${display(review.commit)}`,
    `- **Base** ${review.base ? display(review.base) : '—'}`,
    `- **Local changes** ${review.localChanges ? 'Included' : 'Clean checkout'}`,
    `- **Started** ${review.at}`,
    `- **Approval mode** ${review.approval}`,
    `- **Status** ${labels[review.status]}`,
  ];
  if (review.closure) {
    lines.push(`- **Assessment** ${labels[review.closure.assessment]}`, `- **Closed** ${review.closure.at}`);
    if (review.closure.note) lines.push(`- **Closing note** ${display(review.closure.note)}`);
  }
  lines.push('', '## Checks');
  for (const check of review.checks) {
    const result = review.results[check.id];
    lines.push(
      '', `### ${display(check.name)}`, '',
      `- **Priority** ${check.priority}`,
      `- **Policy** ${check.required ? 'Required' : 'Advisory'}`,
      `- **Criterion** ${display(check.criterion)}`,
      `- **Result** ${labels[result?.status ?? 'not-run']}`,
    );
    if (result) {
      lines.push(`- **Summary** ${display(result.summary)}`);
      for (const evidence of result.evidence) lines.push(`- **Evidence** ${display(evidence)}`);
    }
  }
  if (review.decision) {
    lines.push('', '## Human decision', '', `- **Decision** ${labels[review.decision.decision]}`,
      `- **Recorded** ${review.decision.at}`);
    if (review.decision.note) lines.push(`- **Note** ${display(review.decision.note)}`);
  }
  return `${lines.join('\n')}\n`;
}

function refreshReport(directory) {
  const review = readReview(directory);
  publish(review.report, reportMarkdown(review), true);
  return review;
}

function start(input, paths) {
  if (!Array.isArray(input.checks) || !input.checks.length) throw new Error('Plan at least one check.');
  const checks = input.checks.map((check) => ({
    id: checkId(check.id),
    name: sentence(check.name, 'name'),
    criterion: sentence(check.criterion, 'criterion'),
    priority: option(check.priority, 'priority', ['high', 'normal', 'low']),
    required: option(check.required, 'required', [true, false]),
  }));
  if (new Set(checks.map(({ id }) => id)).size !== checks.length) throw new Error('Check IDs must be unique.');
  const plan = {
    reviewId: randomUUID(),
    projectRoot: paths.location,
    target: sentence(input.target, 'target'),
    commit: sentence(input.commit, 'commit'),
    base: input.base ? sentence(input.base, 'base') : null,
    localChanges: option(input.localChanges ?? false, 'localChanges', [true, false]),
    approval: option(input.approval, 'approval', ['manual', 'automatic']),
    checks,
  };
  const directory = join(paths.directory, plan.reviewId);
  mkdirSync(directory, { recursive: true });
  writeEvent(join(directory, 'plan.json'), plan);
  return refreshReport(directory);
}

function record(input, paths) {
  const directory = reviewPath(paths, input.reviewId);
  const current = readReview(directory);
  const id = checkId(input.checkId);
  if (!current.checks.some((check) => check.id === id)) throw new Error('The check is not in the review plan.');
  const evidence = input.evidence ?? [];
  if (!Array.isArray(evidence)) throw new Error('evidence must be an array of strings.');
  const result = {
    status: option(input.status, 'status', ['passed', 'failed', 'unavailable']),
    summary: sentence(input.summary, 'summary'),
    evidence: evidence.map((item) => sentence(item, 'evidence')),
  };
  if (result.status !== 'unavailable' && !result.evidence.length) {
    throw new Error('A passed or failed check needs at least one item of evidence.');
  }
  if (current.closure) throw new Error('This review is closed. Start a new review to run more checks.');
  writeEvent(join(directory, `check-${id}.json`), result);
  return refreshReport(directory);
}

function assessment(checks, results) {
  const required = checks.filter((check) => check.required);
  if (required.some(({ id }) => results[id]?.status === 'failed')) return 'rejected';
  const hasEvidence = Object.values(results).some((result) => result && result.status !== 'unavailable');
  if (!hasEvidence || required.some(({ id }) => results[id]?.status !== 'passed')) return 'pending';
  return 'approved';
}

function close(input, paths) {
  const directory = reviewPath(paths, input.reviewId);
  const current = readReview(directory);
  const outcome = option(input.outcome ?? 'completed', 'outcome', ['completed', 'cancelled']);
  const note = input.note ? sentence(input.note, 'note') : null;
  const results = current.results;
  writeEvent(join(directory, 'closure.json'), {
    outcome,
    note,
    results,
    assessment: outcome === 'cancelled' ? 'cancelled' : assessment(current.checks, results),
  });
  return refreshReport(directory);
}

function decide(input, paths) {
  const directory = reviewPath(paths, input.reviewId);
  const current = readReview(directory);
  if (!current.closure || current.closure.outcome === 'cancelled' || current.approval !== 'manual') {
    throw new Error('This review cannot accept a human decision.');
  }
  const decision = option(input.decision, 'decision', ['approved', 'rejected']);
  if (decision === 'approved' && current.closure.assessment !== 'approved') {
    throw new Error('Human approval requires an approved assessment. Check the required evidence.');
  }
  writeEvent(join(directory, 'decision.json'), {
    decision,
    note: input.note ? sentence(input.note, 'note') : null,
  });
  return refreshReport(directory);
}

function list(_input, paths) {
  if (!existsSync(paths.directory)) return [];
  return readdirSync(paths.directory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && reviewIdentifier.test(entry.name))
    .filter((entry) => existsSync(join(paths.directory, entry.name, 'plan.json')))
    .map(({ name }) => readReview(join(paths.directory, name)))
    .map(({ reviewId, target, commit, status, at, report }) => ({ reviewId, target, commit, status, at, report }))
    .sort((first, second) => second.at.localeCompare(first.at));
}

const commands = new Map([
  ['start', start], ['record', record], ['close', close], ['decide', decide], ['list', list],
  ['show', (input, paths) => refreshReport(reviewPath(paths, input.reviewId))],
]);

try {
  const [command, flag, inputFile, ...extraArgs] = process.argv.slice(2);
  if (!commands.has(command) || extraArgs.length || (flag !== undefined && (flag !== '--input' || !inputFile))) {
    throw new Error('Usage: node archive.mjs start|record|close|decide|list|show [--input FILE]');
  }
  const input = JSON.parse(readFileSync(inputFile ?? 0, 'utf8').replace(/^\uFEFF/u, ''));
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Expected a JSON object.');
  const output = commands.get(command)(input, project(input.projectRoot));
  process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
} catch (error) {
  process.stderr.write(`Review archive: ${error.message}\n`);
  process.exitCode = 1;
}
