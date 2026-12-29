# SuziJay ImgHub

图床前后端在同一仓库维护。开发时修改 `frontend/src` 或 `functions`，不要直接编辑 `frontend-dist` 里的压缩文件。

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

```sh
npm run test:ui
npm test
npm run build:ui
```

`build:ui` 用 Vue CLI 重新生成 `frontend-dist/`，含 gzip 产物。8080 端口使用该目录，3000 端口使用开发源码。构建不会发布。建议在浏览器依次检查登录、上传、复制外链、匿名读图、素材搜索、存储概览和退出。小屏还应检查菜单与设置导航。

## 旧链接和数据

计划将 `img.suzijay.com` 作为新入口，保留 `img.lunalbl.com` 的读图、上传和删除接口。无需将新域名写死到前端。保持默认 URL 前缀为空，使用请求来源生成完整链接。博客默认使用旧域名和 Hugging Face 通道。两个域名完成同文件验证前，保留博客当前的 `NEXT_PUBLIC_IMGBED_ORIGIN` 设置。

保留文件 ID、元数据和对应存储，尤其是 `/file/blog/` 与 `/file/typora/`。本地回归用例在 `test/suzijay-compat.test.js`，存储调用被隔离。源站删除成功不表示两域的 CDN 或浏览器缓存已同时失效。

上线前另行核对生产备份、数据库迁移、鉴权、两个域名的缓存失效机制、存储用量与大陆网络表现。验证大陆访问时分别记录移动、联通、电信直连的冷缓存和热缓存结果。现有项目接入了 Pages，推送分支也可能触发远端构建。

上游同步仅保留手动触发。GitHub Actions 中的 `Upstream Sync` 会尝试将上游直接合入 `main` 并推送，运行前先在本地分支审查差异、重建前端并确认数据库兼容性。

## 源码和素材

- 后端来自 [CloudFlare-ImgBed v2.8.3](https://github.com/MarSeventh/CloudFlare-ImgBed/tree/db23f0536608c3a071867fb5d4754d9a51856ba8)，保留根目录的 MIT 许可。
- 前端基于 [Sanyue-ImgHub v2.8.3](https://github.com/MarSeventh/Sanyue-ImgHub/tree/096d3b20850abf1b35afd7a66b4b296de05f92e2)，保留 `frontend/LICENSE`。升级时先在隔离分支比对同版本前后端源码，再构建和验证。
- `frontend/public/lunar/` 中的标记和月面图复用 Lunar 的 Moonprint 设计。月面日出来自 `proof-24.webp`，原始数据署名为 NASA SVS, Ernie Wright, LRO LROC and LOLA. SLDEM2015, LOLA and SELENE TC (Barker et al., 2016).
- 登录页使用本地[霞鹜文楷 Regular v1.530](https://github.com/lxgw/LxgwWenKai/releases/tag/v1.530)，许可见 `frontend/public/lunar/OFL.txt`。`frontend/src/assets/fonts/LXGWWenKai-Login.woff2` 为网页子集，包含基础拉丁字符、中英文标点及 `login`、`studio`、`language`、`request` 的中英文文案。新增登录文案时需检查缺字。
