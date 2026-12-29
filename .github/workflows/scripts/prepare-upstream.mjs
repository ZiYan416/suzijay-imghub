import { spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';

const env = process.env;
const source = 'https://github.com/MarSeventh/CloudFlare-ImgBed';
const manifestPath = '.github/breaking-updates/breaking-updates.json';
const keep = ['.github/workflows', 'frontend', 'frontend-dist', 'README.md', 'README_zh.md', 'CONTRIBUTING.md', 'IMGHUB.md'];
const summary = line => appendFileSync(env.GITHUB_STEP_SUMMARY, line + '\n');
const base = env.GITHUB_SHA;
let upstream;
let branch;

function git(args, allowed = [0]) {
  const result = spawnSync('git', args, { encoding: 'utf8', windowsHide: true, maxBuffer: 16 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (!allowed.includes(result.status)) {
    throw new Error(`git ${args[0]} failed (${result.status}): ${result.stderr.trim()}`);
  }
  return { code: result.status, text: result.stdout.trim() };
}

function isAncestor(commit, ref) {
  return git(['merge-base', '--is-ancestor', commit, ref], [0, 1]).code === 0;
}

function reviewNotices() {
  const manifest = JSON.parse(git(['show', `${upstream}:${manifestPath}`]).text);
  if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.updates)) throw new Error('Invalid upstream compatibility manifest.');
  const pending = manifest.updates.filter(update => {
    if (update.enabled === false) return false;
    const commit = update.introducedCommit;
    if (!/^[\w.-]+$/.test(update.id || '') || (commit && !/^[0-9a-f]{40}$/i.test(commit))) {
      throw new Error('Invalid upstream compatibility notice.');
    }
    return !commit || !isAncestor(commit, upstream) || !isAncestor(commit, base);
  });
  const reviewed = env.REVIEWED_UPSTREAM_SHA?.trim();
  if (reviewed && reviewed !== upstream) throw new Error('上游版本已变化，请重新核对当前 SHA。');
  if (!pending.length) return;
  summary('待核对的兼容性公告：' + pending.map(update => update.id).join('、'));
  if (!reviewed) throw new Error('请先阅读兼容性公告，再将本次完整 SHA 填入 reviewed_upstream_sha 重新运行。');
}

function prepare() {
  if (env.GITHUB_ACTIONS !== 'true' || env.GITHUB_REF !== 'refs/heads/main' ||
      !/^\d+$/.test(env.GITHUB_RUN_ID) || !/^\d+$/.test(env.GITHUB_RUN_ATTEMPT) ||
      git(['rev-parse', 'HEAD']).text !== base || git(['status', '--porcelain']).text) {
    throw new Error('请从 main 的干净 Actions 检出运行。');
  }
  git(['fetch', '--no-tags', source + '.git', 'refs/heads/main']);
  upstream = git(['rev-parse', 'FETCH_HEAD^{commit}']).text;
  summary(`上游 [${upstream}](${source}/commit/${upstream}) · [兼容性公告](${source}/blob/${upstream}/${manifestPath}) · [发布说明](${source}/releases)`);
  if (isAncestor(upstream, base)) return summary('当前 main 已包含该上游版本，无需新建分支。');
  reviewNotices();

  branch = `review/upstream-${upstream.slice(0, 12)}-${env.GITHUB_RUN_ID}-${env.GITHUB_RUN_ATTEMPT}`;
  summary('保留本仓库的工作流、前端源码、构建产物及定制说明。请单独核对 [Sanyue-ImgHub 前端](https://github.com/MarSeventh/Sanyue-ImgHub/tree/master) 同版源码、数据库迁移和登录、旧图兼容性。');
  const identity = ['-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com'];
  const merge = git([...identity, 'merge', '--no-ff', '--no-commit', upstream], [0, 1]);
  if (git(['rev-parse', 'MERGE_HEAD']).text !== upstream || (merge.code && !git(['ls-files', '-u']).text)) {
    throw new Error('合并未正常完成，请检查 Git 输出。');
  }
  // Ignore only conflicts in files maintained by this fork. Never run merged code in this write-enabled job.
  git(['restore', '--source=HEAD', '--staged', '--worktree', '--', ...keep]);
  const conflicts = git(['diff', '--name-only', '--diff-filter=U']).text;
  if (conflicts) throw new Error(`存在需要人工解决的冲突：\n${conflicts}`);
  git(['diff', '--cached', '--quiet', base, '--', ...keep]);
  if (!git(['diff', '--cached', '--quiet', base], [0, 1]).code) {
    return summary('排除定制文件后没有待合入的变化，未创建分支。');
  }

  git([...identity, 'commit', '-m', `Merge upstream ${upstream.slice(0, 12)} for review`]);
  const ref = `refs/heads/${branch}`;
  const remote = git(['ls-remote', '--heads', 'origin', 'refs/heads/main', ref]).text;
  if (remote !== `${base}\trefs/heads/main`) throw new Error('main 已移动或审查分支已存在，请重新运行。');
  git(['push', 'origin', `HEAD:${ref}`]);
  summary(`审查分支 \`${branch}\` 已创建。[手动创建 PR](https://github.com/${env.GITHUB_REPOSITORY}/compare/main...${branch}?expand=1)`);
  summary('请在 PR 上完成回归检查，若更新前端则重新构建并提交 frontend-dist。合并时保留合并提交，便于后续跟踪上游。');
}

try {
  prepare();
} catch (error) {
  process.exitCode = 1;
  console.error(error.message);
  if (env.GITHUB_STEP_SUMMARY) {
    summary('准备失败，未更新 main。请查看日志和兼容性公告。');
    if (branch) summary(`
若有合并冲突或 GitHub 拒绝包含工作流变更的推送，请在干净的本地克隆中复现。先审阅上游、解决保留路径以外的冲突，再由有权限的维护者提交和推送审查分支。不要强推。

\`\`\`sh
git fetch origin main
git switch -c ${branch}-local origin/main
git fetch --no-tags ${source}.git refs/heads/main
git merge --no-ff --no-commit ${upstream}
git restore --source=HEAD --staged --worktree -- ${keep.join(' ')}
git status
# 逐项解决冲突并 git add，检查数据库、前端和回归结果后再继续
git commit
git push -u origin ${branch}-local
\`\`\`
`);
  }
}
