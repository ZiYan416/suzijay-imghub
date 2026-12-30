# 参与 SuziJay ImgHub 开发

这里维护 [SuziJay ImgHub](README.md) 的前端、后端和部署产物。请遵循[行为准则](CODE_OF_CONDUCT.md)。提交前先查阅已有讨论和相关测试，遇到数据迁移、鉴权策略或不兼容接口的改动，请先说明影响和恢复办法。

## 工作分支与 PR

1. 从最新的 `main` 建立工作分支，围绕一个问题提交源码、必要的测试和文档。
2. 按下表完成与改动相关的验证。修改界面时，一并检查 [frontend-dist/](frontend-dist/) 的构建差异。
3. 向 `ZiYan416/suzijay-imghub` 的 `main` 提交 PR，说明改动动机、用户可见的变化、兼容性影响和验证结果。明确列出未实测的环境。界面改动可附脱敏截图。
4. 等待审查和回归检查。合入 `main` 会触发 Cloudflare Pages 的生产发布。分支推送也可能生成公开预览，不要提交凭据、私人图片、生产数据库或本地配置。

## 本地验证

先按[项目首页](README.md)配置 Node.js 24 LTS 和两组锁定依赖。以下命令均从仓库根目录运行。

| 改动范围 | 建议验证 |
| --- | --- |
| Vue 组件、登录页、文案或静态资源 | `npm run test:ui` 和 `npm run build:ui`，在本地检查桌面和小屏布局 |
| 上传、读图、删除、鉴权或存储 | `npm test`，核对[双域名兼容用例](test/suzijay-compat.test.js)及匿名访问边界 |
| 数据库与迁移 | 查阅[迁移说明](database/README.md)，在隔离数据上验证升级、历史记录和恢复路径 |
| 运行时、构建或分发 | 按影响范围运行 `npm run test:server`、`npm run test:edgeone`、`npm run test:registry` 及 [Pages 构建检查](.github/workflows/regression.yml) |

尽量扩展已有的[前端测试](frontend/test/README.md)和[后端测试](test/README.md)。回归测试应覆盖变更前能复现的问题，以及需要保留的行为。外链相关改动尤其要保护 `/file/blog/` 和 `/file/typora/` 的文件 ID、内容、类型与访问权限。

## 代码约定

- 复用已有组件、语言资源、认证逻辑和数据库适配器。运行时或存储商特有的代码放在相应适配层。
- 在 [frontend/src/](frontend/src/) 或 [frontend/public/](frontend/public/) 修改界面及素材，使用根目录的构建命令更新产物。避免直接改压缩文件。
- 提交前查看 `git status` 和 `git diff`，排除无关格式变动、缓存、日志、数据库和临时文件。错误报告与截图中不得包含令牌、Cookie 或私人外链。

## 与上游协作

[Upstream Sync](.github/workflows/sync-upstream.yml) 每日或手动检查 [CloudFlare-ImgBed](https://github.com/MarSeventh/CloudFlare-ImgBed) 和 [Sanyue-ImgHub](https://github.com/MarSeventh/Sanyue-ImgHub) 的配套正式版。检查通过后，请从摘要打开 PR 创建链接，审阅迁移文件、前端增量和构建结果。合并时保留两个父提交，供下一次升级核对基线。出现冲突时按[维护指南](IMGHUB.md#上游升级)处理。

若要把通用修复贡献给原项目，请按[上游贡献指南](https://github.com/MarSeventh/CloudFlare-ImgBed/blob/main/CONTRIBUTING.md)选择仓库和目标分支。保留[后端 MIT 许可](LICENSE)、[前端 MIT 许可](frontend/LICENSE)及素材署名。
