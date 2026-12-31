# SuziJay ImgHub 维护指南

图床前后端在 [ZiYan416/suzijay-imghub](https://github.com/ZiYan416/suzijay-imghub) 同仓维护。修改 `frontend/src` 或 `functions`，不要直接编辑 `frontend-dist` 里的压缩文件。

| 项目 | 维护约定 |
| --- | --- |
| 线上入口 | [img.suzijay.com](https://img.suzijay.com)，保留 [img.lunalbl.com](https://img.lunalbl.com) 的历史外链 |
| 生产部署 | Cloudflare Pages 项目 `cloudflare-imgbed`，GitHub `main` 自动发布。根目录执行 `npm install`，输出 `frontend-dist` |
| 生产数据库 | D1 绑定 `img_d1`。保留原库和现有存储渠道。添加 `img_url` KV 会改变数据库选择顺序 |
| 维护入口 | [回归检查](https://github.com/ZiYan416/suzijay-imghub/actions/workflows/regression.yml) · [正式版检查](https://github.com/ZiYan416/suzijay-imghub/actions/workflows/sync-upstream.yml) |

本地目录名不影响部署。旧克隆可用 `git remote set-url origin https://github.com/ZiYan416/suzijay-imghub.git` 更新远端，再用 `git remote -v` 核对。GitHub 仓库、Pages 项目和 npm 包有各自的名称，保留上游的包名及版本检查地址。

## 本地开发

上游推荐 Node.js 24 LTS。首次在仓库根目录安装两组锁定依赖。

```sh
npm ci
npm --prefix frontend ci
```

根目录的 `npm start` 启动本地 Pages 模拟器，仅监听 `127.0.0.1:8080`，使用本地 KV 和 R2。开发界面时在另一个终端运行 `npm run dev:ui`，打开 [本地工作台](http://127.0.0.1:3000/)。开发代理默认指向 8080，可用 `frontend/.env.development.local` 里的 `VUE_APP_BACKEND_URL` 指向其他本地端口。

需要测试登录时，在未纳入版本控制的根目录 `.dev.vars` 中分别设置 `AUTH_CODE`、`BASIC_USER` 和 `BASIC_PASS`。认证码用于上传工作台，另两个值用于管理员登录。请使用本地专用值。未设置认证时上游允许匿名访问，切勿将这种环境暴露到公网。

`/login` 默认选择「上传」，`/adminLogin` 默认选择「管理」。切换登录方式时地址不变，已填凭据会清空。访问受保护的管理页面后，完成管理登录会返回原页面及对应设置项。

在「系统设置 → 网页设置 → 登录页」分别设置上传和管理登录的标题、背景图。标题留空会随语言自动切换，背景留空使用本地月景。图片可以填写单个地址、地址列表（如 `["/file/a.webp","/file/b.webp"]`）或 `bing`。轮播使用全局背景切换间隔，系统启用减少动效时停留在一张图。关闭全局「启用背景图」后只显示表单。

关闭「显示登录切换入口」后，两个登录地址仍可直接访问。修改上传密码、管理员账号和密码请前往「安全设置 → 认证管理」。

在上传设置中选本地 R2 测试文件，上传后打开素材库确认文件可见。退出会清除上传与管理两类会话。本地数据保存在 `data/`。

## 构建与验证

从最新 `main` 建立工作分支。修改界面后先构建，再运行会读取产物的测试。不要在同一工作目录并发执行构建与后端测试。

```sh
npm run test:ui
npm run build:ui
npm test
node --test "test/maintenance/*.test.mjs"
```

`build:ui` 用 Vue CLI 重新生成 `frontend-dist/`，含 gzip 产物，生产构建不输出 source map。提交源码及对应产物。CI 会另行构建，检查文件内容、预压缩文件清单和解压结果。若比对失败，可以在 3 天内下载该次 Actions 的 `frontend-dist-…` 产物，核对平台、文件名和内容差异。Pages 安装脚本仅打包 SQL、生成部署清单，不会替你编译 Vue。

升级 Webpack 或 Terser 后，可从两个不同的检出路径分别构建并对照结果。Webpack 在压缩后才替换懒加载文件的临时哈希，按字符频率分配变量名会把临时哈希的差异带入主脚本。[vue.config.js](frontend/vue.config.js) 使用 Webpack 的固定标识符序列，并按最终内容命名文件。

服务端上传回归请使用 Node.js 24。更换 Node.js 主版本后，在该版本下重新执行 `npm ci`，避免混用 SQLite 原生模块。依赖维护时可分别运行 `npm audit --omit=dev` 和 `npm --prefix frontend audit --omit=dev`。先区分 Pages、独立 Node 服务和浏览器实际使用的依赖，再用独立 PR 更新锁文件和回归测试。

本地 8080 端口使用已构建目录，3000 端口使用开发源码。建议在浏览器依次检查登录、上传、复制外链、匿名读图、素材搜索、存储概览和退出。小屏还应检查菜单与设置导航。

在 PowerShell 7 下可用以下命令验证真正的 Pages Functions 构建。CI 使用相同的烟雾测试。Miniflare 只使用临时 D1 或 KV、临时 R2 和随机凭据，禁用对外请求。

```powershell
$env:CF_PAGES = '1'
try {
    node deploy/profiles/postinstall.mjs
    if ($LASTEXITCODE) { throw 'Pages 安装脚本失败' }
} finally {
    Remove-Item Env:CF_PAGES
}
npx --no-install wrangler pages functions build functions --outdir data/ci-pages-build
if ($LASTEXITCODE) { throw 'Pages 打包失败' }
node test/smoke/pages.mjs data/ci-pages-build/index.js
```

## 旧链接和数据

`img.suzijay.com` 和 `img.lunalbl.com` 共用同一 Pages 项目。保留旧域名的读图、上传和删除接口。保持默认 URL 前缀为空，使用请求来源生成完整链接。博客默认使用旧域名和 Hugging Face 通道，图床发版无需修改博客的 `NEXT_PUBLIC_IMGBED_ORIGIN`。

保留文件 ID、元数据和对应存储，尤其是 `/file/blog/` 与 `/file/typora/`。本地回归用例在 `test/suzijay-compat.test.js`，存储调用被隔离。源站删除成功不表示两域的 CDN 或浏览器缓存已同时失效。

上传认证码和管理密码分开维护。忘记上传密码时，用管理账号打开[安全设置](https://img.suzijay.com/systemConfig#security)，在「认证管理 → 用户端认证」中设置并确认新密码。不要勾选清除密码。改密会注销对应类型的会话。数据库中已设置的认证值优先于环境变量。全量认证重置会同时清除两套认证设置和会话，缺少回退凭据时可能开放匿名访问。

[大陆三网实测样图](https://img.suzijay.com/file/globalping-suzijay.webp) 是固定文件 `HMzmCUK1.webp` 的只读别名，仅在新域名生效。请保留这个文件名和别名。别名直接走原文件的权限、有效期和存储读取，无须跳转或指定来源页。状态页的东北亚和北美西部检查仍从博客引用原地址并核对完整文件。更换样图时请同步更新状态仓库中的检查配置。

## 上游升级

[Upstream Sync](https://github.com/ZiYan416/suzijay-imghub/actions/workflows/sync-upstream.yml) 每天北京时间 05:17 检查 [CloudFlare-ImgBed](https://github.com/MarSeventh/CloudFlare-ImgBed/releases) 与 [Sanyue-ImgHub](https://github.com/MarSeventh/Sanyue-ImgHub/releases) 的[最新正式版](https://docs.github.com/en/rest/releases/releases#get-the-latest-release)。也可以在 Actions 中选择 `main` 手动运行。两边的版本与完整提交记录在 [upstream.json](.github/upstream.json)。

定时检查只在工作流合入默认分支且已启用后运行。GitHub 可能延迟任务，公开仓库长期无活动后也可能暂停定时运行。合入后先在 Actions 确认启用状态，再手动运行一次。详见 [GitHub 调度规则](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)。

| 检查结果 | 接下来会发生什么 |
| --- | --- |
| 两个正式版不一致，或均与基线一致 | 摘要说明原因，等待下一次检查 |
| 发现配套的新版本 | 列出两个版本的源码差异、迁移文件及需单独核对的定制路径，尝试合并并运行检查 |
| 新的兼容性公告 | 先阅读摘要中的公告和迁移说明，确认可升级后手动填写本次后端完整 SHA 到 `reviewed_upstream_sha`。日常留空 |
| 发生冲突、标签被改写、版本倒退、测试失败或主分支移动 | 停止发布审查分支。看摘要和失败步骤，检查版本、冲突文件和本地定制 |
| 已有同版本的审查分支 | 保留分支上的人工修改，复用原来的 PR 入口 |
| 全部通过 | 推送 `review/upstream-vX.Y.Z`。从任务摘要打开比较链接，由维护者创建 PR |

### 自动合并的范围

- 后端保留原提交关系。保留本仓库的工作流、维护测试和项目说明。后端分发包中的页面不会替换本地前端。
- 前端提取从基线到新标签的增量，在 `frontend/` 下三方合并。保留 `.github`、`README.md` 和 `public/lunar`。其他本地定制与上游修改重叠时，Git 会报告冲突，需逐文件审阅。
- 只读任务在 Node 24 下构建本地前端、运行前后端测试及 Pages、独立服务和 EdgeOne 检查。候选代码不会拿到推送权限。写入任务从初始提交重新合成候选源码，核对 Git 树 ID，再带上通过检查的前端产物，仅推送审查分支。工作流不申请 PR 写权限。
- 用 [GITHUB_TOKEN 推送](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow)不会自动触发另一轮普通 push 检查，所以推送前已做回归。维护者创建 PR 后再看完整的 Regression tests 和 Pages 结果。分支推送可能产生 Pages 预览，请先确认预览不绑定生产数据库和存储，再做写入验证。

### 冲突处理与发布

在独立、干净的克隆中从最新 `origin/main` 建立本地审查分支。按摘要核对两个正式标签的提交，后端用 `git merge --no-ff --no-commit` 合并，再按[脚本](.github/workflows/scripts/prepare-upstream.mjs)中的 `keep` 列表从 HEAD 保留定制路径。处理后端冲突后，再以 `git diff --binary --full-index` 导出两个前端标签的增量，使用 `git apply --3way --index --directory=frontend` 应用。核对跳过的工作流差异，更新两个基线提交并重建产物。不要将脚本中的冲突保护改成强制覆盖。

发布前核对登录、上传、公开浏览、外链和数据库变化。确认可发布后，向本仓库 `main` 提交 PR，选择 **Create a merge commit** 保留后端上游历史。若 GitHub 拒绝包含工作流历史的推送，请由有权限的维护者在本地审查后提交，不扩大 Actions 权限。不要用 Sync fork 直接覆盖生产分支。

## 发布与回退

| 阶段 | 操作 |
| --- | --- |
| 合并前 | 记录上一成功的 Pages 生产部署和 Git 提交。涉及数据库时，在 D1 的 Time Travel 取得当前书签，核对可恢复期限，另备份重要原图。书签、导出文件和令牌不要入库 |
| 合并后 | 对照 Pages 部署的提交，核对自定义域和证书。匿名请求 `/api/auth/sessionCheck` 应显示两项认证均开启，访问 `/api/manage/list` 应返回 401 |
| 外链 | 以博客 Referer 通过两个域名 GET 同一批 `/file/…` 图片，比较响应状态、类型、字节数和 SHA-256。仅做 HEAD 不能确认原图可读取。大陆访问测试需分别记录移动、联通、电信直连的冷缓存和热缓存结果 |
| 回退 | 故障时在 Pages 的部署列表回退到上一成功的生产版本，复查鉴权及图片，再通过修复或回退 PR 让 `main` 与线上一致。不要强推重写历史 |

首次业务请求可能触发 D1 迁移。Pages 代码回退不会回退数据库。若需要恢复 D1，先暂停写入、保存当前状态并确认恢复点之后的写入如何处理。只有确认数据库受损且可接受写入损失时才使用恢复书签。参阅 [Pages 回退](https://developers.cloudflare.com/pages/configuration/rollbacks/) 和 [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)。

## 源码和素材

- 后端来自 [CloudFlare-ImgBed](https://github.com/MarSeventh/CloudFlare-ImgBed)，前端基于 [Sanyue-ImgHub](https://github.com/MarSeventh/Sanyue-ImgHub)。两个正式版本的准确提交见 [upstream.json](.github/upstream.json)。保留根目录及 `frontend/` 下的两份 MIT 许可。
- 图床标志延续 Lunar 的菱形轮廓和月弧，取景框内为升起的月亮。`frontend/public/lunar/` 中的月面图来自 Lunar 的 Moonprint 设计。月面日出来自 `proof-24.webp`，原始数据署名为 NASA SVS, Ernie Wright, LRO LROC and LOLA. SLDEM2015, LOLA and SELENE TC (Barker et al., 2016).
- 图链错误响应继续使用 `frontend/public/static/media/` 下的 `404.png`、`BlockImg.png` 和 `WhiteListOn.png`。替换时保留路径和 PNG 格式，上传预览失败用 `frontend/src/assets/404.png`。
- 登录页使用本地[霞鹜文楷 Regular v1.530](https://github.com/lxgw/LxgwWenKai/releases/tag/v1.530)，许可见 `frontend/public/lunar/OFL.txt`。`frontend/src/assets/fonts/LXGWWenKai-Login.woff2` 为网页子集，包含基础拉丁字符、中英文标点及 `login`、`studio`、`language`、`request` 的中英文文案。新增登录文案时需检查缺字。
