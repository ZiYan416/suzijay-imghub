import { spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const env = process.env;
const publish = process.argv[2] === '--publish';
const base = env.GITHUB_SHA;
const backend = 'https://github.com/MarSeventh/CloudFlare-ImgBed';
const frontend = 'https://github.com/MarSeventh/Sanyue-ImgHub';
const pinsPath = '.github/upstream.json';
const manifestPath = '.github/breaking-updates/breaking-updates.json';
const keep = ['.github/workflows', pinsPath, 'test/maintenance', 'frontend', 'frontend-dist',
  'README.md', 'README_zh.md', 'CONTRIBUTING.md', 'IMGHUB.md'];
const uiPaths = ['.', ':(exclude).github', ':(exclude)README.md', ':(exclude)public/lunar'];
const identity = ['-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com'];
const sha = /^[0-9a-f]{40}$/;
const summary = line => appendFileSync(env.GITHUB_STEP_SUMMARY, line + '\n');

function git(args, { allowed = [0], input } = {}) {
  const result = spawnSync('git', args, { input, encoding: 'utf8', windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (!allowed.includes(result.status)) {
    throw new Error(`git ${args[0]} failed (${result.status}): ${result.stderr.trim()}`);
  }
  return { code: result.status, text: result.stdout.trim(), raw: result.stdout, error: result.stderr.trim() };
}

function isAncestor(old, current) {
  return git(['merge-base', '--is-ancestor', old, current], { allowed: [0, 1] }).code === 0;
}

function versionParts(tag) {
  if (!/^v(0|[1-9]\d{0,6})\.(0|[1-9]\d{0,6})\.(0|[1-9]\d{0,6})$/.test(tag)) {
    throw new Error('只接受 v主版本.次版本.修订号 格式的正式发布标签。');
  }
  return tag.slice(1).split('.').map(Number);
}

function remoteTag(url, version) {
  const ref = `refs/tags/${version}`;
  const tags = git(['ls-remote', '--tags', url + '.git', ref, ref + '^{}']).text.split('\n');
  const target = tags.find(line => line.endsWith('^{}')) || tags[0];
  const commit = target.split('\t')[0];
  if (!sha.test(commit)) throw new Error(`找不到 ${url} 的正式标签 ${version}。`);
  return commit;
}

function fetchTag(url, version, previous) {
  git(['fetch', '--no-tags', url + '.git', `refs/tags/${version}`]);
  const commit = git(['rev-parse', 'FETCH_HEAD^{commit}']).text;
  if (!isAncestor(previous, commit)) throw new Error(`${url} 的版本历史已分叉，请人工核对。`);
  return commit;
}

function listFiles(args) {
  return git(['diff', '--name-only', '--no-renames', '-z', ...args]).raw.split('\0').filter(Boolean);
}

function report(title, paths) {
  if (!paths.length) return;
  summary(`\n**${title}（${paths.length}）**`);
  for (const path of paths.slice(0, 60)) {
    summary('- `' + path.replace(/[`\x00-\x1f]/g, '?').slice(0, 200) + '`');
  }
  if (paths.length > 60) summary('其余文件见上方完整差异链接。');
}

function reviewNotices(upstream) {
  const manifest = JSON.parse(git(['show', `${upstream}:${manifestPath}`]).text);
  if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.updates)) throw new Error('上游兼容性公告格式有变。');
  const pending = manifest.updates.filter(update => {
    if (update.enabled === false) return false;
    const commit = update.introducedCommit;
    if (!/^[\w.-]+$/.test(update.id || '') || (commit && !sha.test(commit))) {
      throw new Error('上游兼容性公告内容无效。');
    }
    return !commit || !isAncestor(commit, upstream) || !isAncestor(commit, base);
  });
  const reviewed = env.REVIEWED_UPSTREAM_SHA?.trim();
  if (reviewed && reviewed !== upstream) throw new Error('上游版本已变化，请重新核对当前 SHA。');
  if (!pending.length) return;
  report('需要人工确认的兼容性公告', pending.map(update => update.id));
  if (!reviewed) throw new Error('阅读公告并确认影响后，在手动入口填写 reviewed_upstream_sha。');
}

function mergeSources(before, after) {
  const merge = git([...identity, 'merge', '--no-ff', '--no-commit', after.backend], { allowed: [0, 1] });
  if (git(['rev-parse', 'MERGE_HEAD']).text !== after.backend || (merge.code && !git(['ls-files', '-u']).text)) {
    throw new Error('后端合并未正常完成，请检查 Git 输出。');
  }
  // The backend distribution is generated separately. Never replace fork-owned automation or UI.
  git(['restore', '--source=HEAD', '--staged', '--worktree', '--', ...keep]);
  const conflicts = listFiles(['--diff-filter=U']);
  if (conflicts.length) {
    report('后端合并冲突', conflicts);
    throw new Error('后端冲突需要人工解决。');
  }
  git(['diff', '--cached', '--quiet', base, '--', ...keep]);

  // The UI is vendored under frontend/, with independent history. Only apply the release delta.
  const patch = git(['diff', '--binary', '--full-index', '--no-renames', before.frontend, after.frontend, '--', ...uiPaths]).raw;
  if (patch) {
    const applied = git(['apply', '--index', '--3way', '--directory=frontend', '-'], { input: patch, allowed: [0, 1] });
    if (applied.code) {
      report('前端合并冲突', listFiles(['--diff-filter=U']));
      throw new Error(`前端补丁需要人工合并。\n${applied.error}`);
    }
  }
  writeFileSync(pinsPath, JSON.stringify(after, null, 2) + '\n');
  git(['add', '--', pinsPath]);
  return git(['write-tree']).text;
}

function checkRemote(branch) {
  const main = 'refs/heads/main';
  const ref = `refs/heads/${branch}`;
  const refs = git(['ls-remote', '--heads', 'origin', main, ref]).text.split('\n');
  if (!refs.includes(`${base}\t${main}`)) throw new Error('main 已移动，请从最新的 main 重新运行。');
  return refs.some(line => line.endsWith('\t' + ref));
}

function installTestedAssets() {
  const dir = join(env.RUNNER_TEMP, 'tested-ui');
  if (!existsSync(join(dir, 'index.html'))) throw new Error('缺少已测试的前端首页。');
  for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (entry.name.startsWith('.') || (!entry.isDirectory() && !entry.isFile())) {
      throw new Error('构建产物包含隐藏文件、链接或特殊文件。');
    }
  }
  git(['rm', '-qr', '--', 'frontend-dist']);
  cpSync(dir, 'frontend-dist', { recursive: true });
  git(['add', '-f', '--', 'frontend-dist']);
}

function prepare() {
  if (env.GITHUB_ACTIONS !== 'true' || env.GITHUB_REF !== 'refs/heads/main' ||
      !/^[\w.-]+\/[\w.-]+$/.test(env.GITHUB_REPOSITORY || '') || !sha.test(base) ||
      git(['rev-parse', 'HEAD']).text !== base || git(['status', '--porcelain']).text) {
    throw new Error('请从 main 的干净 Actions 检出运行。');
  }
  if (publish && !sha.test(env.TESTED_TREE)) throw new Error('缺少上一步验证通过的源码树。');
  const pins = JSON.parse(readFileSync(pinsPath, 'utf8'));
  const current = versionParts(pins.version);
  const version = env.BACKEND_RELEASE;
  const next = versionParts(version);
  versionParts(env.FRONTEND_RELEASE);
  summary(`基线 ${pins.version} · [后端 ${version}](${backend}/releases/tag/${version}) · [前端 ${env.FRONTEND_RELEASE}](${frontend}/releases/tag/${env.FRONTEND_RELEASE})`);
  if (version !== env.FRONTEND_RELEASE) return summary('两个正式版尚未配套，等待下一次检查。');
  const delta = next.map((n, i) => n - current[i]).find(n => n !== 0);
  if (delta < 0) throw new Error('上游正式版早于当前基线，拒绝自动降级。');
  if (!sha.test(pins.backend) || !sha.test(pins.frontend) || !isAncestor(pins.backend, base) ||
      remoteTag(backend, pins.version) !== pins.backend || remoteTag(frontend, pins.version) !== pins.frontend) {
    throw new Error('基线提交与历史或已发布的标签不一致，请人工核对两个来源。');
  }
  if (!delta) return summary('两个来源均已是当前正式版，没有需要推送的更新。');

  const branch = `review/upstream-${version}`;
  const link = `https://github.com/${env.GITHUB_REPOSITORY}/compare/main...${branch}?expand=1`;
  const review = `\`${branch}\` · [手动创建 PR](${link})`;
  if (checkRemote(branch)) return summary(`已有审查分支，保留现有提交。${review}`);

  const after = {
    version,
    backend: fetchTag(backend, version, pins.backend),
    frontend: fetchTag(frontend, version, pins.frontend),
  };
  summary(`\n后端 \`${after.backend}\` · [完整差异](${backend}/compare/${pins.backend}...${after.backend}) · [兼容性公告](${backend}/blob/${after.backend}/${manifestPath})`);
  summary(`\n前端 \`${after.frontend}\` · [完整差异](${frontend}/compare/${pins.frontend}...${after.frontend})`);
  const changed = listFiles([pins.backend, after.backend]);
  const ui = listFiles([pins.frontend, after.frontend]);
  report('数据库及迁移文件', changed.filter(path => /(^database\/|migration|\.sql$)/i.test(path)));
  report('上游修改的本仓库保留路径', changed.filter(path => keep.some(name => path === name || path.startsWith(name + '/'))));
  report('前端发布差异', ui);
  summary('\n前端按两个正式版之间的补丁与本地定制做三方合并，跳过 .github、README.md 和 public/lunar。后端自带页面不进入候选版本。');
  reviewNotices(after.backend);
  const tree = mergeSources(pins, after);
  if (!publish) {
    appendFileSync(env.GITHUB_OUTPUT, `version=${version}\ntree=${tree}\n`);
    return summary('\n已准备候选源码，检查通过后才会推送审查分支。');
  }
  if (tree !== env.TESTED_TREE) throw new Error('重建结果与已测试源码不同，请重新检查发布标签。');
  installTestedAssets();
  git([...identity, 'commit', '-m', `Review upstream ${version} and rebuild SuziJay ImgHub`]);
  if (checkRemote(branch)) throw new Error('同名审查分支刚刚建立，保留现有提交。');
  git(['push', 'origin', `HEAD:refs/heads/${branch}`]);
  summary(`\n已创建审查分支 ${review}`);
  summary('请人工复核登录、外链、数据库和 Pages 预览，合并时选择 Create a merge commit。');
}

try {
  prepare();
} catch (error) {
  process.exitCode = 1;
  console.error(error.message);
  if (env.GITHUB_STEP_SUMMARY) {
    summary('\n未更新 main。' + error.message.split('\n')[0].replace(/[<>`]/g, '').slice(0, 220));
    summary('若有冲突，请在干净的本地审查分支复现并手工处理。详见仓库 IMGHUB.md 的上游升级章节。');
  }
}
