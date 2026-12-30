# SuziJay ImgHub

[图床首页](https://img.suzijay.com) · [维护指南](IMGHUB.md) · [前端开发](frontend/README.md) · [贡献指南](CONTRIBUTING.md)

SuziJay 的个人图床，负责博客配图和日常素材的上传、整理与外链访问。界面沿用 Lunar 的视觉设计，上传工作台和管理后台共用登录页，分别使用上传认证码和管理员账号。

新版入口是 [img.suzijay.com](https://img.suzijay.com)。已发布的 `img.lunalbl.com/file/…` 外链继续可用，博客文章无需批量替换图片地址。

## 本地运行

使用 Node.js 24 LTS 和 npm，在仓库根目录安装前后端依赖。

```sh
git clone https://github.com/ZiYan416/suzijay-imghub.git
cd suzijay-imghub
npm ci
npm --prefix frontend ci
```

要测试登录，在根目录新建 `.dev.vars`，用本地测试值设置 `AUTH_CODE`、`BASIC_USER` 和 `BASIC_PASS`。未配置认证时服务可能允许匿名访问，请保持本地监听，不要提交该文件或使用生产凭据。

在两个终端分别运行 `npm start` 和 `npm run dev:ui`。前者在 [8080](http://127.0.0.1:8080/) 提供 Pages 接口和已构建的页面，后者在 [3000](http://127.0.0.1:3000/) 提供支持热更新的界面。

## 代码与发布

| 目录 | 用途 |
| --- | --- |
| [frontend/](frontend/) | Vue 源码、静态素材和前端测试 |
| [functions/](functions/) | Pages Functions、鉴权和存储适配 |
| [database/](database/) | 数据库结构与迁移 |
| [frontend-dist/](frontend-dist/) | Pages 使用的前端产物，由 `npm run build:ui` 生成 |
| [test/](test/) | 后端回归、文件外链兼容和部署测试 |

在同一仓库维护前后端。从 `main` 创建工作分支，验证后通过 PR 合入 `main`，由 Cloudflare Pages 发布。`Upstream Sync` 每天检查两个上游的配套正式版，也支持手动触发。检查通过后只创建审查分支，由维护者核对定制界面、旧链接与数据库兼容性，再开 PR 和合并。详见[维护指南](IMGHUB.md)。

## 来源与许可

- 后端基于 MarSeventh 的 [CloudFlare-ImgBed](https://github.com/MarSeventh/CloudFlare-ImgBed)，保留[原 MIT 许可](LICENSE)。项目源自 [Telegraph-Image](https://github.com/cf-pages/Telegraph-Image)。
- 前端基于 MarSeventh 的 [Sanyue-ImgHub](https://github.com/MarSeventh/Sanyue-ImgHub)，保留[前端 MIT 许可](frontend/LICENSE)。
- 登录页使用[霞鹜文楷](https://github.com/lxgw/LxgwWenKai)网页子集，遵循 [SIL OFL 1.1](frontend/public/lunar/OFL.txt)。月面图与其他素材的来源和署名见[维护指南](IMGHUB.md)。

上游的通用部署方案、存储渠道和 API 说明可查阅 [CloudFlare ImgBed 文档](https://cfbed.sanyue.de/)。
