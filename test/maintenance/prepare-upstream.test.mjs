import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

const script = resolve('.github/workflows/scripts/prepare-upstream.mjs');
const manifest = '.github/breaking-updates/breaking-updates.json';
const pins = '.github/upstream.json';
const version = 'v2.10.0';
const branch = 'review/upstream-' + version;
const customized = ['.github/workflows/sync-upstream.yml', 'test/maintenance/local.js', 'frontend/README.md',
  'frontend/public/lunar/imghub.svg', 'README.md', 'README_zh.md', 'CONTRIBUTING.md', 'IMGHUB.md'];
const labels = ['title', 'two', 'three', 'four', 'five', 'six', 'seven', 'caption'];
const page = (title, caption) => [title, ...labels.slice(1, -1), caption].join('\n');

function fixture(t) {
  const parent = resolve('data/review');
  mkdirSync(parent, { recursive: true });
  const dir = mkdtempSync(join(parent, 'upstream-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const origin = join(dir, 'origin.git');
  const backend = join(dir, 'backend');
  const frontend = join(dir, 'frontend');
  const main = join(dir, 'main');
  const summary = join(dir, 'summary.md');
  const output = join(dir, 'outputs');
  const env = {
    ...process.env, GIT_ALLOW_PROTOCOL: 'file', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: join(dir, 'empty.config'),
    GIT_AUTHOR_NAME: 'test', GIT_AUTHOR_EMAIL: 'test@example.com', GIT_COMMITTER_NAME: 'test', GIT_COMMITTER_EMAIL: 'test@example.com',
  };
  const git = (cwd, ...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8', windowsHide: true }).trim();
  function commit(cwd, changes) {
    for (const [file, value] of Object.entries(changes)) {
      mkdirSync(dirname(join(cwd, file)), { recursive: true });
      writeFileSync(join(cwd, file), value + '\n');
    }
    git(cwd, 'add', '.');
    git(cwd, 'commit', '-qm', 'fixture');
    return git(cwd, 'rev-parse', 'HEAD');
  }
  function release(cwd, changes, tag = version) {
    const id = commit(cwd, changes);
    git(cwd, 'tag', '-a', tag, '-m', tag);
    return id;
  }
  git(dir, 'init', '-q', '-b', 'main', backend);
  git(dir, 'init', '-q', '-b', 'master', frontend);
  const current = 'v2.9.3';
  const before = {
    version: current,
    backend: release(backend, {
      [manifest]: '{"schemaVersion":1,"updates":[]}', 'backend.js': 'original', 'frontend-dist/index.html': 'original',
      ...Object.fromEntries(customized.map(path => [path, 'original'])),
    }, current),
    frontend: release(frontend, {
      'src/page.vue': page('upstream', 'original'), 'README.md': 'original', 'public/lunar/imghub.svg': 'original',
      'src/remove.js': 'old',
    }, current),
  };
  git(dir, 'clone', '-q', backend, main);
  const base = commit(main, {
    [pins]: JSON.stringify(before), 'local.js': 'custom', 'frontend-dist/index.html': 'baseline',
    'frontend-dist/stale.js': 'obsolete', 'frontend/src/page.vue': page('Lunar', 'original'), 'frontend/src/remove.js': 'old',
    ...Object.fromEntries(customized.map(path => [path, 'custom'])),
  });
  git(dir, 'clone', '-q', '--bare', main, origin);
  let attempt = 0;
  function run({ publish, reviewed = '', back = version, ui = version, ref = 'refs/heads/main' } = {}) {
    const checkout = join(dir, 'checkout-' + ++attempt);
    git(dir, 'clone', '-q', origin, checkout);
    git(checkout, 'checkout', '-q', '--detach', base);
    for (const [path, repo] of [[backend, 'CloudFlare-ImgBed'], [frontend, 'Sanyue-ImgHub']]) {
      git(checkout, 'config', `url.${pathToFileURL(path).href}.insteadOf`, `https://github.com/MarSeventh/${repo}.git`);
    }
    writeFileSync(summary, '');
    writeFileSync(output, '');
    const args = publish === undefined ? [script] : [script, '--publish'];
    const result = spawnSync(process.execPath, args, {
      cwd: checkout, encoding: 'utf8', windowsHide: true,
      env: { ...env, GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: 'example/fork', GITHUB_REF: ref,
        GITHUB_SHA: base, GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: summary, REVIEWED_UPSTREAM_SHA: reviewed,
        RUNNER_TEMP: dir, TESTED_TREE: publish || '', BACKEND_RELEASE: back, FRONTEND_RELEASE: ui },
    });
    const tree = readFileSync(output, 'utf8').match(/tree=(\w+)/)?.[1];
    return { ...result, summary: readFileSync(summary, 'utf8'), tree };
  }
  return {
    base, before, run,
    back: changes => release(backend, { 'backend.js': 'updated', ...changes }),
    ui: changes => release(frontend, { 'src/page.vue': page('upstream', 'updated'), ...changes }),
    removeSource: () => git(frontend, 'rm', '-q', 'src/remove.js'),
    moveMain() {
      const id = commit(main, { 'another.js': 'independent' });
      git(main, 'push', '-q', origin, 'main');
      return id;
    },
    artifact(name = 'index.html') {
      mkdirSync(join(dir, 'tested-ui'), { recursive: true });
      writeFileSync(join(dir, 'tested-ui', name), 'tested dist');
    },
    branches: () => git(origin, 'for-each-ref', '--format=%(refname:short)', 'refs/heads/review'),
    read: path => git(origin, 'show', `${branch}:${path}`),
    files: () => git(origin, 'ls-tree', '-r', '--name-only', branch),
    main: () => git(origin, 'rev-parse', 'main'),
    parents: () => git(origin, 'show', '-s', '--format=%P', branch),
  };
}

test('unchanged or mismatched stable releases wait; a pre-release, downgrade, or non-main run cannot publish', t => {
  const repo = fixture(t);
  const current = repo.before.version;
  const already = repo.run({ back: current, ui: current });
  assert.equal(already.status, 0, already.stderr);
  assert.match(already.summary, /当前正式版/);
  assert.equal(already.tree, undefined);
  const waiting = repo.run({ ui: current });
  assert.equal(waiting.status, 0, waiting.stderr);
  assert.match(waiting.summary, /尚未配套/);
  assert.equal(waiting.tree, undefined);
  for (const tag of ['v2.7.0', 'v2.10.0-rc1', 'v2.10.0\nextra']) {
    assert.equal(repo.run({ back: tag, ui: tag }).status, 1);
  }
  assert.equal(repo.run({ ref: 'refs/heads/dev' }).status, 1);
  assert.equal(repo.branches(), '');
  assert.equal(repo.main(), repo.base);
});

test('review checks both sources, keeps local edits, and publishes the tested build exactly once', t => {
  const repo = fixture(t);
  const backend = repo.back({
    ...Object.fromEntries(customized.map(path => [path, 'upstream'])),
    'frontend-dist/other.js': 'upstream only', '.github/workflows/new.yml': 'upstream only',
    'database/migrations/123.sql': 'migration', [manifest]: '{"schemaVersion":1,"updates":[{"id":"migration"}]}',
  });
  repo.removeSource();
  const frontend = repo.ui({ 'src/new.js': 'new source', 'README.md': 'not imported',
    '.github/workflows/new.yml': 'not imported', 'public/lunar/imghub.svg': 'not imported' });

  const pending = repo.run();
  assert.equal(pending.status, 1);
  assert.match(pending.summary, /reviewed_upstream_sha/);
  assert.match(pending.summary, /123\.sql/);
  assert.match(pending.summary, /src\/page\.vue/);
  assert.equal(repo.run({ reviewed: repo.base }).status, 1);
  const plan = repo.run({ reviewed: backend });
  assert.equal(plan.status, 0, plan.stderr);
  assert.match(plan.tree, /^[0-9a-f]{40}$/);
  assert.equal(repo.branches(), '');
  assert.equal(repo.run({ publish: plan.tree, reviewed: backend }).status, 1, 'missing artifact');
  repo.artifact();
  const result = repo.run({ publish: plan.tree, reviewed: backend });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(repo.branches(), branch);
  assert.equal(repo.parents(), `${repo.base} ${backend}`);
  assert.equal(repo.read('backend.js'), 'updated');
  for (const path of customized) assert.equal(repo.read(path), 'custom', path);
  assert.equal(repo.read('frontend/src/page.vue'), page('Lunar', 'updated'));
  assert.equal(repo.read('frontend/src/new.js'), 'new source');
  assert.doesNotMatch(repo.files(), /stale\.js|new\.yml|other\.js|remove\.js/);
  assert.equal(repo.read('frontend-dist/index.html'), 'tested dist');
  assert.deepEqual(JSON.parse(repo.read(pins)), { version, backend, frontend });
  assert.ok(result.summary.includes(`/compare/main...${branch}?expand=1`));
  const duplicate = repo.run();
  assert.equal(duplicate.status, 0, duplicate.stderr);
  assert.match(duplicate.summary, /已有审查分支/);
  assert.equal(duplicate.tree, undefined);
  assert.equal(repo.main(), repo.base);
});

for (const side of ['backend', 'frontend']) {
  test(`a ${side} conflict is named and never pushed`, t => {
    const repo = fixture(t);
    repo.back(side === 'backend' ? { 'local.js': 'incompatible' } : {});
    repo.ui(side === 'frontend' ? { 'src/page.vue': page('different', 'original') } : {});
    const result = repo.run();
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.summary, side === 'backend' ? /local\.js/ : /frontend\/src\/page\.vue/);
    assert.match(result.summary, /冲突/);
    assert.equal(result.tree, undefined);
    assert.equal(repo.branches(), '');
    assert.equal(repo.main(), repo.base);
  });
}

test('a different tree, an unsafe artifact, and a moved main are refused', t => {
  const repo = fixture(t);
  repo.back();
  repo.ui();
  const plan = repo.run();
  assert.equal(plan.status, 0, plan.stderr);
  repo.artifact();
  const changed = repo.run({ publish: repo.base });
  assert.equal(changed.status, 1);
  assert.match(changed.summary, /已测试源码不同/);
  repo.artifact('.gitignore');
  const unsafe = repo.run({ publish: plan.tree });
  assert.equal(unsafe.status, 1);
  assert.match(unsafe.summary, /隐藏文件/);
  const newMain = repo.moveMain();
  const stale = repo.run({ publish: plan.tree });
  assert.equal(stale.status, 1);
  assert.match(stale.summary, /main 已移动/);
  assert.equal(repo.branches(), '');
  assert.equal(repo.main(), newMain);
});
