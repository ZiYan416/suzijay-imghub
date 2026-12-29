import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

const script = resolve('.github/workflows/scripts/prepare-upstream.mjs');
const manifest = '.github/breaking-updates/breaking-updates.json';
const customized = ['.github/workflows/sync-upstream.yml', 'frontend/README.md', 'frontend-dist/index.html',
  'README.md', 'README_zh.md', 'CONTRIBUTING.md', 'IMGHUB.md'];

function fixture(t) {
  const parent = resolve('data/review');
  mkdirSync(parent, { recursive: true });
  const dir = mkdtempSync(join(parent, 'upstream-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const fork = join(dir, 'fork');
  const origin = join(dir, 'origin.git');
  const upstream = join(dir, 'upstream');
  const summary = join(dir, 'summary.md');
  const env = {
    ...process.env, GIT_ALLOW_PROTOCOL: 'file', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: join(dir, 'empty.config'),
    GIT_AUTHOR_NAME: 'test', GIT_AUTHOR_EMAIL: 'test@example.com', GIT_COMMITTER_NAME: 'test', GIT_COMMITTER_EMAIL: 'test@example.com',
  };
  const git = (cwd, ...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8', windowsHide: true }).trim();
  const commit = (cwd, changes) => {
    for (const [file, value] of Object.entries(changes)) {
      mkdirSync(dirname(join(cwd, file)), { recursive: true });
      writeFileSync(join(cwd, file), value + '\n');
    }
    git(cwd, 'add', '.');
    git(cwd, 'commit', '-qm', 'fixture');
    return git(cwd, 'rev-parse', 'HEAD');
  };

  git(dir, 'init', '-q', '-b', 'main', upstream);
  commit(upstream, { [manifest]: '{"schemaVersion":1,"updates":[]}', 'backend.js': 'original',
    ...Object.fromEntries(customized.map(path => [path, 'original'])) });
  git(dir, 'clone', '-q', upstream, fork);
  const base = commit(fork, { ...Object.fromEntries(customized.map(path => [path, 'custom'])), 'local.js': 'custom' });
  git(dir, 'clone', '-q', '--bare', fork, origin);
  git(fork, 'remote', 'set-url', 'origin', origin);
  git(fork, 'config', `url.${pathToFileURL(upstream).href}.insteadOf`, 'https://github.com/MarSeventh/CloudFlare-ImgBed.git');
  git(fork, 'checkout', '-q', '--detach');

  function run(sha = '') {
    writeFileSync(summary, '');
    const result = spawnSync(process.execPath, [script], {
      cwd: fork, encoding: 'utf8', windowsHide: true,
      env: { ...env, GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: 'example/fork', GITHUB_REF: 'refs/heads/main',
        GITHUB_SHA: base, GITHUB_RUN_ID: '42', GITHUB_RUN_ATTEMPT: '2', GITHUB_STEP_SUMMARY: summary, REVIEWED_UPSTREAM_SHA: sha },
    });
    assert.equal(git(origin, 'rev-parse', 'main'), base);
    return { ...result, summary: readFileSync(summary, 'utf8') };
  }
  return {
    base, run, change: changes => commit(upstream, changes),
    branches: () => git(origin, 'for-each-ref', '--format=%(refname:short)', 'refs/heads/review'),
    read: ref => git(origin, 'show', ref),
    tree: ref => git(origin, 'rev-parse', ref),
    parents: ref => git(origin, 'show', '-s', '--format=%P', ref),
  };
}

test('up-to-date and customized-only changes create no remote branch', t => {
  const repo = fixture(t);
  assert.equal(repo.run().status, 0);
  repo.change({ 'frontend-dist/index.html': 'upstream bundle' });
  const result = repo.run();
  assert.equal(result.status, 0, result.stderr);
  assert.equal(repo.branches(), '');
});

test('approval must match the announced SHA; review retains both parents and all local customizations', t => {
  const repo = fixture(t);
  const upstream = repo.change({
    ...Object.fromEntries(customized.map(path => [path, 'upstream'])),
    'backend.js': 'updated', 'frontend-dist/other.js': 'upstream only', '.github/workflows/new.yml': 'upstream only',
    [manifest]: '{"schemaVersion":1,"updates":[{"id":"migration"}]}',
  });
  assert.equal(repo.run().status, 1);
  assert.equal(repo.run(repo.base).status, 1);
  assert.equal(repo.branches(), '');
  const result = repo.run(upstream);
  assert.equal(result.status, 0, result.stderr);
  const branch = `review/upstream-${upstream.slice(0, 12)}-42-2`;
  assert.equal(repo.branches(), branch);
  assert.equal(repo.parents(branch), `${repo.base} ${upstream}`);
  assert.equal(repo.read(branch + ':backend.js'), 'updated');
  for (const path of customized) assert.equal(repo.read(branch + ':' + path), 'custom');
  for (const path of ['frontend', 'frontend-dist', '.github/workflows']) {
    assert.equal(repo.tree(branch + ':' + path), repo.tree('main:' + path));
  }
  assert.ok(result.summary.includes(`/compare/main...${branch}?expand=1`));
});

test('a backend conflict fails with local recovery steps and publishes nothing', t => {
  const repo = fixture(t);
  repo.change({ 'local.js': 'conflict' });
  const result = repo.run();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /local\.js/);
  assert.match(result.summary, /git switch -c review\/upstream-/);
  assert.equal(repo.branches(), '');
});
