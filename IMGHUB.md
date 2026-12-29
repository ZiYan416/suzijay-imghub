# SuziJay ImgHub 维护指南

图床前后端在 [ZiYan416/suzijay-imghub](https://github.com/ZiYan416/suzijay-imghub) 同仓维护。修改 `frontend/src` 或 `functions`，不要直接编辑 `frontend-dist` 里的压缩文件。

| 项目 | 维护约定 |
| --- | --- |
| 线上入口 | [img.suzijay.com](https://img.suzijay.com)，保留 [img.lunalbl.com](https://img.lunalbl.com) 的历史外链 |
| 生产部署 | Cloudflare Pages 项目 `cloudflare-imgbed`，GitHub `main` 自动发布。根目录执行 `npm install`，输出 `frontend-dist` |
| 生产数据库 | D1 绑定 `img_d1`。保留原库和现有存储渠道。添加 `img_url` KV 会改变数据库选择顺序 |
| 维护入口 | [回归检查](https://github.com/ZiYan416/suzijay-imghub/actions/workflows/regression.yml) · [手动检查上游](https://github.com/ZiYan416/suzijay-imghub/actions/workflows/sync-upstream.yml) |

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

## 手动升级上游

1. 在 Actions 的 `Upstream Sync` 选择 `main`，首次运行留空 `reviewed_upstream_sha`。工作流只取官方后端 `main` 的一个确定提交，可能包含尚未发布的改动。查看任务摘要里的提交与兼容性公告。若被公告阻止，读完并确认影响后，用摘要里的完整 SHA 重跑。上游变动后需要重新审查。
2. 有可合并变化时，工作流创建 `review/upstream-…` 审查分支并提供打开 PR 的链接。无变化时不推送。冲突或权限错误时，按任务摘要在干净的本地分支复现。不会推送到 `main` 或主动发布。任何分支推送都可能触发 Pages 预览，验证写操作前先确认预览没有绑定生产库和存储。
3. 审查分支保留本项目的 `frontend/`、`frontend-dist/`、`.github/workflows/` 和定制说明。逐项查看后端、登录、数据库迁移、部署和工作流的上游差异。需要更新前端时，另从 Sanyue-ImgHub 的 `master` 核对匹配版本，合入所需源码、保留 Lunar 定制，再本地构建。更新下方两个来源提交。
4. 由维护者向本仓库 `main` 打开 PR。先看回归和 Pages 检查，再审阅实际差异。升级分支应使用 **Create a merge commit** 保留上游提交关系。不要用 GitHub 的 Sync fork 直接覆盖生产分支。

## 发布与回退

| 阶段 | 操作 |
| --- | --- |
| 合并前 | 记录上一成功的 Pages 生产部署和 Git 提交。涉及数据库时，在 D1 的 Time Travel 取得当前书签，核对可恢复期限，另备份重要原图。书签、导出文件和令牌不要入库 |
| 合并后 | 对照 Pages 部署的提交，核对自定义域和证书。匿名请求 `/api/auth/sessionCheck` 应显示两项认证均开启，访问 `/api/manage/list` 应返回 401 |
| 外链 | 以博客 Referer 通过两个域名 GET 同一批 `/file/…` 图片，比较响应状态、类型、字节数和 SHA-256。仅做 HEAD 不能确认原图可读取。大陆访问测试需分别记录移动、联通、电信直连的冷缓存和热缓存结果 |
| 回退 | 故障时在 Pages 的部署列表回退到上一成功的生产版本，复查鉴权及图片，再通过修复或回退 PR 让 `main` 与线上一致。不要强推重写历史 |

首次业务请求可能触发 D1 迁移。Pages 代码回退不会回退数据库。若需要恢复 D1，先暂停写入、保存当前状态并确认恢复点之后的写入如何处理。只有确认数据库受损且可接受写入损失时才使用恢复书签。参阅 [Pages 回退](https://developers.cloudflare.com/pages/configuration/rollbacks/) 和 [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)。

## 源码和素材

- 后端来自 [CloudFlare-ImgBed v2.8.3](https://github.com/MarSeventh/CloudFlare-ImgBed/tree/db23f0536608c3a071867fb5d4754d9a51856ba8)，保留根目录的 MIT 许可。
- 前端基于 [Sanyue-ImgHub v2.8.3](https://github.com/MarSeventh/Sanyue-ImgHub/tree/096d3b20850abf1b35afd7a66b4b296de05f92e2)，保留 `frontend/LICENSE`。升级时先在隔离分支比对同版本前后端源码，再构建和验证。
- `frontend/public/lunar/` 中的标记和月面图复用 Lunar 的 Moonprint 设计。月面日出来自 `proof-24.webp`，原始数据署名为 NASA SVS, Ernie Wright, LRO LROC and LOLA. SLDEM2015, LOLA and SELENE TC (Barker et al., 2016).
- 登录页使用本地[霞鹜文楷 Regular v1.530](https://github.com/lxgw/LxgwWenKai/releases/tag/v1.530)，许可见 `frontend/public/lunar/OFL.txt`。`frontend/src/assets/fonts/LXGWWenKai-Login.woff2` 为网页子集，包含基础拉丁字符、中英文标点及 `login`、`studio`、`language`、`request` 的中英文文案。新增登录文案时需检查缺字。
