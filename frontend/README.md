# SuziJay ImgHub 前端

这里是 [SuziJay ImgHub](../README.md) 的 Vue 3 前端。源码和 Pages Functions 位于同一仓库，开发、测试和构建均可从仓库根目录完成。

## 开发

首次安装依赖时，在仓库根目录执行 `npm ci` 和 `npm --prefix frontend ci`，使用 Node.js 24 LTS。需要本地登录时，先按[维护指南](../IMGHUB.md)配置根目录的 `.dev.vars`。不要把上传密码或管理员凭据填入 `VUE_APP_*` 变量，它们会进入浏览器端代码。

| 终端 | 命令 | 用途 |
| --- | --- | --- |
| 1 | `npm start` | 启动本地 Pages 模拟器，提供 API 和已构建界面 |
| 2 | `npm run dev:ui` | 启动 [Vue 开发服务器](http://127.0.0.1:3000/)，修改源码后热更新 |

开发代理默认将 `/api` 和 `/file` 请求转到 `http://127.0.0.1:8080`。如需调整本地后端端口，在 `frontend/.env.development.local` 中设置 `VUE_APP_BACKEND_URL`。代理规则见 [vue.config.js](vue.config.js)。

## 工作台

- 桌面使用单色站标和侧栏。平板收起文字标签，手机使用底部导航。浅色与深色的共用色值在 [studio.css](src/styles/studio.css)，导航在 [StudioNav.vue](src/components/StudioNav.vue)。
- 素材库可用 Ctrl / ⌘ + K 搜索。桌面网格支持调节缩略图大小。图片获得焦点后按 Enter 或空格打开，左右键切换，上下键缩放，Esc 关闭。预览底部列出相邻图片。
- 设置分类、搜索和保存可在同一工具栏操作。公开浏览按服务端权限显示目录和文件。404、白名单与限制访问共用 [StatusPage.vue](src/views/StatusPage.vue)。
- 版式和操作参考 Apple 的[工具栏](https://developer.apple.com/design/human-interface-guidelines/toolbars)、[材质](https://developer.apple.com/design/human-interface-guidelines/materials)与[辅助功能](https://developer.apple.com/design/human-interface-guidelines/accessibility)指南。保持 Lunar 的衬线标题、暖色和月面登录页。

## 修改和验证

- 组件和页面位于 [src/](src/)，文案位于 [src/locales/](src/locales/)，Lunar 素材位于 [public/lunar/](public/lunar/)。
- 修改登录页时，检查[上传登录](http://127.0.0.1:3000/login)和[管理登录](http://127.0.0.1:3000/adminLogin)之间的切换、错误提示和小屏布局。新增文字时核对霞鹜文楷子集是否覆盖所需字符。
- 在根目录运行 `npm run test:ui` 和 `npm run build:ui`。构建会重写 [frontend-dist/](../frontend-dist/)。在 [本地 Pages](http://127.0.0.1:8080/) 复核构建结果，随源码提交对应产物。

更多细节见[前端测试说明](test/README.md)和[贡献指南](../CONTRIBUTING.md)。前端基于 [MarSeventh/Sanyue-ImgHub](https://github.com/MarSeventh/Sanyue-ImgHub)，保留 [MIT 许可](LICENSE)和[字体许可](public/lunar/OFL.txt)。
