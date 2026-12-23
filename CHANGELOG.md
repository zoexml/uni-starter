# 更新日志

本文件记录 uni-starter 的版本更新记录，格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [1.1.0] - 2026-12-23

补齐上传、客服会话、WebView 调试与分页示例，完善隐私授权和全局 loading 基建，重构请求层并清理无用代码与依赖。

### ✨ Features | 新功能

- **文件上传与头像裁剪**
  - 新增 `useUpload` 文件直传封装：取凭证 → `uni.uploadFile` 直传对象存储 → 归一化结果，支持批量串行上传、进度回调与 mock 本地模拟上传 ([9d58464](https://github.com/zoexml/uni-starter/commit/9d58464))
  - 上传示例改用 `wd-upload`，新增头像裁剪上传示例（`wd-img-cropper`）([de76f20](https://github.com/zoexml/uni-starter/commit/de76f20), [6748d6b](https://github.com/zoexml/uni-starter/commit/6748d6b))
- **示例中心**
  - 新增复杂表单示例与埋点适配器示例 ([b5acab2](https://github.com/zoexml/uni-starter/commit/b5acab2))
  - 示例中心迁移至 `src/pages/example` 独立分包，新增 `VITE_ENABLE_EXAMPLE` 开关；`.env.production` 默认关闭，生产包不包含示例页 ([094655e](https://github.com/zoexml/uni-starter/commit/094655e))
- **客服与 WebView**
  - 新增客服会话页与示例数据，支持消息收发、快捷回复与图片消息 ([a1887a2](https://github.com/zoexml/uni-starter/commit/a1887a2))
  - WebView 新增桥接调用日志与调试面板：记录方法、入参、结果与错误码（最多 30 条），`debug=1` 时展示环境与调用日志 ([29bb18e](https://github.com/zoexml/uni-starter/commit/29bb18e))
- **分页与 Mock**
  - 收藏与搜索页接入 alova `usePagination` 真实分页；引入 `@alova/mock`，未配置 `VITE_SERVER_BASEURL` 时由 mock 适配器接管请求 ([4d3e57e](https://github.com/zoexml/uni-starter/commit/4d3e57e))
- **隐私授权与全局 loading**
  - 新增 `usePrivacy` 与全局 `PrivacyPopup`，按微信 `onNeedPrivacyAuthorization` 流程实现；`manifest.config.ts` 的 `__usePrivacyCheck__` 默认关闭 ([9709428](https://github.com/zoexml/uni-starter/commit/9709428))
  - 新增 `src/utils/loading.ts` + `useLoading`，请求层支持 `meta.loading`（引用计数、延迟显示、401/后台兜底关闭）([9709428](https://github.com/zoexml/uni-starter/commit/9709428))
- **登录与页面**
  - 统一手机号验证码登录流程，新增 `usePhoneAuth` / `useLoginRedirect`；微信手机号一键登录由 `ENABLE_PHONE_AUTH` 控制，默认关闭 ([9709428](https://github.com/zoexml/uni-starter/commit/9709428))
  - 重构首页、我的页；协议详情接入 `mp-html`，替换原生 `rich-text` ([9709428](https://github.com/zoexml/uni-starter/commit/9709428), [39e63b7](https://github.com/zoexml/uni-starter/commit/39e63b7))
- **偏好与界面**
  - 品牌色统一为 `#0055FE`；首页图标改用 `wd-icon`，移除对 carbon 图标集的依赖 ([1f45c3f](https://github.com/zoexml/uni-starter/commit/1f45c3f), [3fde74b](https://github.com/zoexml/uni-starter/commit/3fde74b))

### ♻️ Refactors | 重构

- 页面请求统一收敛到 `@/apis`（新增 content/service API 与领域类型），页面不再直接引用 `@/mocks/*`；修复 http 主实例始终使用 `AdapterUniapp` 导致 mock 适配器未接管的问题；业务错误改为抛出带 `error.code` 的干净 message ([24b0876](https://github.com/zoexml/uni-starter/commit/24b0876))
- 删除废弃的 `src/utils/platform.ts`，平台判断统一复用 `getRuntimePlatform()` ([55edbdd](https://github.com/zoexml/uni-starter/commit/55edbdd))
- 清理无用代码与资源：移除未使用的静态图片、`src/utils/escape.ts`、`src/utils/index.ts` 中未引用工具、`refreshTokenApi`、`ContentTypeEnum`、`AgreementMeta`、`CustomRequestOptions`、`PageParams`、`validateValue`、`clearRegisteredAdapters`、`openWebView` 等导出；同步类型定义与 README/AGENTS 文档 ([c635b9b](https://github.com/zoexml/uni-starter/commit/c635b9b))

### 🐛 Fixes | 修复

- 修复 mock 响应结构与业务信封不一致、mock 取参错误导致 mock 模式下请求失败的问题 ([9709428](https://github.com/zoexml/uni-starter/commit/9709428), [24b0876](https://github.com/zoexml/uni-starter/commit/24b0876))
- 修复 mock 验证码回填与退出登录未捕获异常 ([bfd2094](https://github.com/zoexml/uni-starter/commit/bfd2094))
- 修复 mock 环境下上传结果无法预览 ([bf3ab6b](https://github.com/zoexml/uni-starter/commit/bf3ab6b))
- 修复设置页清除缓存时未保留登录态与搜索历史 ([6148b57](https://github.com/zoexml/uni-starter/commit/6148b57))
- 修复 Navbar 外部 `click-left` 仍触发内置返回 ([878e759](https://github.com/zoexml/uni-starter/commit/878e759))
- 修复若干小程序端样式与交互问题（`wd-icon` 字号、箭头图标、主题色展示、`custom-class` 等）([9709428](https://github.com/zoexml/uni-starter/commit/9709428))

### 🔧 Chores | 工程

- 升级 `vite` 到 5.4.21、`postcss` 到 8.5.23，并 override `cross-spawn` 到 7.1.2，修复安全告警 ([0a40dd1](https://github.com/zoexml/uni-starter/commit/0a40dd1), [5f7bfbc](https://github.com/zoexml/uni-starter/commit/5f7bfbc), [7655b05](https://github.com/zoexml/uni-starter/commit/7655b05))
- 清理未使用依赖与失效平台脚本 ([e077bb9](https://github.com/zoexml/uni-starter/commit/e077bb9))
- `tsconfig.json` 移除已废弃的 `esModuleInterop`；ESLint 解除对 `src/apis` 的忽略并修复上传接口文件末尾换行；`.gitignore` 增加 `unpackage` 与 `.codegraph`；移除不可用的 `ncu` 脚本；README 与 AGENTS 同步当前配置、目录与提交规范 ([c635b9b](https://github.com/zoexml/uni-starter/commit/c635b9b))
- 文档与组件说明同步 WebView、mp-html、示例中心及 API 调用方式 ([9709428](https://github.com/zoexml/uni-starter/commit/9709428), [39e63b7](https://github.com/zoexml/uni-starter/commit/39e63b7), [24b0876](https://github.com/zoexml/uni-starter/commit/24b0876), [bfd2094](https://github.com/zoexml/uni-starter/commit/bfd2094), [c635b9b](https://github.com/zoexml/uni-starter/commit/c635b9b))

### 📌 升级提示

- 示例中心已迁移至 `src/pages/example` 独立分包，生产环境默认关闭；存在示例页路径引用或依赖生产包内示例页时需同步调整。
- 本版本清理了未使用的导出与工具函数；自定义代码若引用 `openWebView`、`refreshTokenApi` 等，请改用 `buildWebViewPageRoute` / `buildWebViewPageUrl` 或按需自行实现。

## [1.0.0] - 2026-10-10

首个正式版本。模板基建与业务示例齐备，可直接作为新项目起点。

### ✨ Features | 新功能

- **登录注册**
  - 手机号验证码登录 / 注册，未注册手机号自动创建账号 ([104ce73](https://github.com/zoexml/uni-starter/commit/104ce73))
  - 微信授权登录
  - 微信一键手机号授权登录：新增 `AuthPhone` 授权弹窗组件与 `usePhoneAuth` composable，补齐 `PhoneAuthPayload` 类型、mock 实现与真实接口入口 ([2b3c3de](https://github.com/zoexml/uni-starter/commit/2b3c3de))
- **用户中心**：资料卡片、角色与权限码展示、`hasPermission` 权限判断、退出登录
- **业务分包页面**：关于我们、协议与条款（含富文本详情）、设置（主题色 / 清缓存 / 退出登录）、我的收藏、搜索（历史记录 + 热门关键词）([2cd5a4e](https://github.com/zoexml/uni-starter/commit/2cd5a4e))
- **自定义 tabbar**：策略切换为 `CUSTOM_TABBAR_WITH_CACHE`，基于 `wd-tabbar` 重写实现，新增「发现」「消息」两个 tab ([934826e](https://github.com/zoexml/uni-starter/commit/934826e))
- **首页重构**：登录态感知的问候区、四格快捷入口、内置能力清单 ([7c8bff4](https://github.com/zoexml/uni-starter/commit/7c8bff4))
- **请求层**：alova + 响应拦截统一处理状态码与业务错误码，token 注入与刷新逻辑预留
- **主题系统**：主题色切换与持久化、明暗模式、跟随 Wot UI 主题变量注入
- **埋点上报**：内存队列 + 批量冲刷 + 失败持久化重试，页面浏览自动上报
- **WebView 容器**：统一页面入口、域名白名单、桥接协议（`setTitle` / `close` / `navigate` / `share` / `getToken` / `getUserInfo` / `getEnv`）
- **统一分享**：`useShare` 注册转发卡片与朋友圈，H5 端天然降级
- **通用组件**：ActionSheet、ConfirmDialog、DatePicker、OptionPicker、TouchDialog、ExpandableText、GoodsCard、InformationCard、FloatingService、AuthPhone

### ♻️ Refactors | 重构

- 登录页视觉重设计：渐变品牌头部 + 悬浮表单卡片，移除导航栏标题，底部背景通栏铺满 ([104ce73](https://github.com/zoexml/uni-starter/commit/104ce73))
- 页面目录统一收敛为 `src/pages/main`（主包）+ `src/pages/business`（分包）两级，消除平级的 `pages-xxx` 目录 ([68135cb](https://github.com/zoexml/uni-starter/commit/68135cb))
- 抽出 `useLoginRedirect` 统一登录后回跳规则，供验证码登录与手机号授权登录共用 ([104ce73](https://github.com/zoexml/uni-starter/commit/104ce73))
- 首页、示例中心等页面改用语义色变量与卡片化布局，统一底部安全区留白

### 🐛 Fixes | 修复

- 登录回跳目标页增加路由白名单校验：旧链接、分享卡片或外部桥接传入的失效路径不再触发 `switchTab: page not found`，改为回退默认页 ([68135cb](https://github.com/zoexml/uni-starter/commit/68135cb))
- tabbar 切换与 WebView 内部跳转补充失败兜底，统一回退首页 ([68135cb](https://github.com/zoexml/uni-starter/commit/68135cb))
- `wd-icon` 的 `size` 静态属性会被 UnoCSS attributify 剥离，改用 `custom-style` 设置字号
- 自定义 tabbar 遮挡页面内容：新增 `--app-tabbar-height` 变量，各 tab 页根容器据此留出底部空间 ([934826e](https://github.com/zoexml/uni-starter/commit/934826e))

### 🔧 Chores | 工程

- 移除页面中 `useShare` 的手动导入，改用自动引入 ([930ace9](https://github.com/zoexml/uni-starter/commit/930ace9))
- 开启 pnpm `shamefullyHoist` 提升依赖兼容性 ([2cf4597](https://github.com/zoexml/uni-starter/commit/2cf4597))
- 「关于我们」页版本号改为读取 `package.json`，与 manifest 的 `versionName` / `versionCode` 同源

### ⚠️ Breaking Changes | 破坏性变更

- 页面路径全面调整：主包 `pages/index/index` → `pages/main/index/index`，其余 tab 页同理；原 `pages-business/*` 统一变为 `pages/business/*`。**升级已有分支时需同步修改 `homePage`、`tabbar` 的 `pagePath`、登录页与回跳路径等硬编码路径，并重新编译小程序产物** ([68135cb](https://github.com/zoexml/uni-starter/commit/68135cb))

### 📦 环境要求

- Node.js >= 22，包管理器固定为 pnpm（`preinstall` 钩子强制）

## [0.1.0]

早期模板基础版本：z-paging 接入、基础工具函数与 Loading 组件等。