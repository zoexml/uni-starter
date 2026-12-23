# uni-starter
一个注重"功能"和"开发体验"的 uni-app 模板。

## 🛠️ 技术栈

- ⚡️ [vite5](https://vitejs.dev/) - 构建工具
- 🖖 [vue3](https://vuejs.org/) - 渐进式框架
- 🎨 [unocss](https://unocss.dev/) - 原子化 CSS 引擎
- 🚦 [uni-mini-router](https://github.com/uni-helper/uni-mini-router) - 小程序路由管理器
- 🚀 [alova](https://alova.js.org/) - 轻量级请求策略库
- 🎯 [Wot UI](https://wot-ui.cn/) - Vue3 UI 框架
- 📜 [z-paging](https://z-paging.zxlee.cn/) - 上拉加载下拉刷新组件
- 📦 [pinia](https://pinia.vuejs.org/) - 状态管理
- 🔷 [typescript](https://www.typescriptlang.org/) - JavaScript 超集
- 🔧 [@uni-helper/eslint-config](https://github.com/uni-helper/eslint-config) - 代码规范

## 已接入的优化方案

- [root](https://github.com/uni-ku/root) - 根组件和页面容器增强
- [bundle-optimizer](https://github.com/uni-ku/bundle-optimizer) - 分包优化

## 🔨 快速开始

```bash
# node 版本大于等于 node22@latest
# 安装依赖
pnpm install

# 开发
pnpm dev            # H5
pnpm dev:mp-weixin     # 微信小程序

# 打包
pnpm build
```

## ✨ 特性

- 使用 `pnpm clean`（rimraf）快速清理 `node_modules`
- 依赖升级可临时使用 `npx npm-check-updates`，谨慎更新（见 [npm-check-updates](https://github.com/raineorshine/npm-check-updates)）

### 🎨 主题系统

- 运行时动态切换主题
- 基于 CSS 变量实现
- 支持小程序和 H5

### ⚡️ 请求管理

- 基于 alova 的请求策略
- 预留 worma 接口生成配置（`pnpm api`，需先在根目录放置 `openapi.json`；当前 `src/apis/` 为手写封装）
- 全局 loading：请求层按 `meta.loading` 开关接管，引用计数保证并发只显示一次、延迟阈值保证快请求不闪烁（见「全局 loading」）
- 使用 alova 内置请求共享，避免重复请求
- Token 自动注入，支持可选双 token 刷新
- 需要重试的请求优先使用 alova 官方 `useRetriableRequest`
- 推荐安装 alova 的 vscode 插件提升开发体验

### 🛡️ 全局错误处理

- Vue 组件错误通过 `app.config.errorHandler` 捕获
- uni-app 应用错误通过 `onError` 捕获
- 未处理的 Promise 异常通过 `onUnhandledRejection` 捕获
- 支持生产环境上报到 Sentry 或自定义错误收集接口
- 内置短时间重复错误去重，避免同一异常连续刷屏

### 🚀 开发体验

- 常用 API 自动引入（Vue / VueUse / Uni-app / Pinia / uni-mini-router / Wot UI / Alova Client）
- ESLint + UnoCSS 代码规范
- TypeScript 类型支持、Vue3 代码片段
- `src/composables`、`src/stores`、`src/utils` 下的导出自动引入
- 文件直传封装（`useUpload`）：取直传凭证 → 上传对象存储 → 归一化结果，签名接口可替换，未配置后端时默认走 mock
- 全局 loading：请求层按 `meta.loading` 接管，也可用 `useLoading().withLoading` 包裹异步任务

### 📱 路由增强

- 如何使用: [uni-mini-router](https://moonofweisheng.github.io/uni-mini-router/guide/usage.html)
- 基于 name 的路由跳转
- 路由守卫拦截、权限控制、页面预加载
- 权限判断通过 `useUserStore().hasPermission(permission)` 在页面 `v-if` 中使用

### 📦 分包优化

- 所有页面统一收敛在 `src/pages/` 下：主包为 `src/pages/main/`（首页、发现、消息、我的、登录），业务二级页面统一放在 `src/pages/business/`（`about`、`agreement`、`favorites`、`search`、`service`、`settings`、`webview`），示例中心单独放在 `src/pages/example/`。
- `vite.config.ts` 通过 `UniPages({ dir: 'src/pages/main', subPackages: ['src/pages/business', 'src/pages/example'] })` 注册主包与分包目录；示例中心由 `VITE_ENABLE_EXAMPLE` 控制，`.env.production` 默认关闭，生产包不包含示例页。
- 新增业务页面直接放进 `src/pages/business/` 即可，需要独立分包时再往 `subPackages` 数组里加一项。
- 注意 `dir` 与 `subPackages` 不能互相包含（uni-pages 扫描主包与分包时共用同一份 `exclude`），所以主包页面必须放在独立子目录里。
- 异步跨包调用
- 组件异步加载
- 分包预加载
- 支持小程序和 H5 来自 [uni-ku/bundle-optimizer](https://github.com/uni-ku/bundle-optimizer)

### 🔐 小程序隐私协议

- 按微信官方《小程序隐私协议开发指南》实现，开关在 `manifest.config.ts` 的 `mp-weixin.__usePrivacyCheck__`（**默认关闭**：关闭时微信不做运行时拦截；开启前必须先在后台声明收集类型，见下方 ⚠️）
- `usePrivacy` 统一处理三条链路：隐私接口被动触发授权弹窗、敏感操作前主动预检、授权状态查询
- `PrivacyPopup` 全局挂载在 `App.ku.vue`，「同意」按钮使用 `open-type="agreePrivacyAuthorization"`，满足基础库的点击校验
- 开启检查后，页面可在敏感操作前 `await requirePrivacyAuthorize()` 做预检（如手机号授权、选图），未同意时先弹隐私弹窗；关闭检查时该预检会直接返回 true
- 非微信端（H5 / App / 其他小程序）全部降级为「视为已授权」，打开隐私政策时回退到本地协议页
- ⚠️ 隐私接口（`chooseImage` / `chooseMedia` / `getLocation` 等）必须先在「公众平台 → 设置 → 服务内容声明 → 用户隐私保护指引」中声明对应收集类型，否则小程序端会直接报 `fail api scope is not declared in the privacy agreement`；H5 没有这一层，同一个接口两端表现不同
- 示例页：`src/pages/example/privacy/index.vue`

### 🌐 WebView 容器

- WebView 页面位于 `src/pages/business/webview/index.vue`。
- WebView 相关常量、白名单校验、桥接协议和容器状态统一维护在 `src/composables/useWebView.ts`。
- 所有外部 WebView 都统一通过该公共页面打开；页面内只传 `title` 和 `url`，不要为单个链接新增页面。
- 路由跳转优先使用 `buildWebViewPageRoute({ title, url })` 配合 `uni-mini-router` 的 name 模式；无 router 上下文时可用 `buildWebViewPageUrl({ title, url })` 拼出页面地址后调用 `uni.navigateTo`。
- 访问控制通过 `DEFAULT_WEBVIEW_ACCESS_RULES` 配置域名、路径、开放桥接方法和是否需要登录；默认公共规则允许 HTTPS 链接，特定业务域名规则应放在通配规则之前。
- 桥接方法包括 `setTitle`、`close`、`navigate`、`share`、`getToken`、`getUserInfo`、`getEnv`。

## 📖 开发指南

### 开发环境

- Node.js: 22+（`package.json` 的 `engines` 已限定）
- 包管理器: pnpm(节省磁盘空间)
- IDE: VSCode(会自动推荐插件安装)

### 文档说明

- 代码中包含详细的示例和注释，建议通过阅读源码来掌握框架用法
- 代码结构清晰简单，容易理解和上手

### 组件说明

- 组件通过 `vite-plugin-uni-components` 自动引入，无需手动 `import`
- 内置 `z-paging` 列表组件（easycom）
- 优化的自定义 TabBar
- 自定义组件使用说明见 [src/components/README.md](./src/components/README.md)

### 工具函数

- 全局加载状态：`src/utils/loading.ts`（纯逻辑）+ `useLoading`（响应式封装）

接口缓存与加密解密**不预置实现**，按需引入即可：

- 接口缓存优先用 alova 的 `cacheFor`（L1 内存 / L2 持久化，`l1Cache`、`l2Cache` 均可注入自定义适配器），不要另写一套 storage 缓存
- base64 用 `uni.arrayBufferToBase64` / `uni.base64ToArrayBuffer`；
  md5、aes 只在与后端约定的签名 / 加密传输场景使用，按需安装依赖（如 `spark-md5`、`crypto-js`），模板不预置以免每个项目都背这份体积

### HTTP 请求

HTTP 实例在 `src/utils/http.ts` 中统一创建，业务接口优先放到 `src/apis/` 下复用同一个 `http` 实例。

当前请求层约定：

- 基于 `@alova/adapter-uniapp` 和 `alova/vue`，适配 uni-app 多端请求。
- `shareRequest: true` 显式开启 alova 请求共享，相同 method、url、headers、params、body 的并发请求会共享进行中的请求。
- 请求超时时间统一为 `5000ms`。
- 请求前通过 `createServerTokenAuthentication` 自动注入 `Authorization: Bearer <token>`。
- `401` 会进入 token 过期处理；`VITE_AUTH_MODE = 'double'` 且存在 `refreshToken` 时会尝试刷新 token，失败后清空登录态并跳转登录页。
- 上传、下载请求会直接返回原始响应，不走业务响应解包。
- 普通请求默认按 `IResponse<T>` 解包，业务成功返回 `data`，业务错误和 HTTP 错误会统一抛出 `Error`。

请求 meta 支持：

```ts
http.Get('/example', {
  meta: {
    toast: false,
  },
})
```

- `meta.toast = false`：关闭当前请求的全局错误 toast。
- `meta.authRole = 'login'`：登录类接口标记，避免被鉴权逻辑当作普通业务请求处理。
- `meta.authRole = 'refresh'`：刷新 token 接口标记，避免刷新流程递归触发自身。

请求重试不在全局拦截器中处理。需要重试的页面请求优先使用 alova 官方 `useRetriableRequest`：

```ts
import { useRetriableRequest } from 'alova/client'
import { http } from '@/utils/http'

const userRequest = http.Get('/user/profile')
const { data, loading, error } = useRetriableRequest(userRequest, {
  retry: 2,
  backoff: {
    delay: 1000,
    multiplier: 2,
  },
})
```

不要对非幂等请求默认开启重试，例如创建订单、支付、提交表单等操作应由业务显式确认是否可以重试。

### 全局 loading

请求层按 `meta.loading` 接管全局 loading，页面不需要手动 `uni.showLoading` / `uni.hideLoading`：

```ts
// 提交类请求：自定义文案
http.Post('/order', payload, { meta: { loading: '提交中...' } })

// 对象写法可配置阈值与遮罩
http.Get('/report', { meta: { loading: { title: '生成中...', delay: 600, mask: false } } })
```

`meta.loading` 支持三种写法：`true`（默认文案）、字符串（自定义文案）、对象（`title` / `delay` / `mask`）。
缺省不显示 —— 列表、首屏这类已有骨架屏或组件内 loading 的场景不要开启。

实现拆成两层，与埋点一致：

- `src/utils/loading.ts` — 纯工具层：引用计数、延迟显示、状态订阅，不依赖 Vue
- `src/composables/useLoading.ts` — 响应式封装：`pendingCount` / `visible` / `title` 只读状态 + `withLoading`

行为约定：

- **引用计数**：并发请求只显示一次，最后一个请求结束才关闭
- **延迟显示**：默认 400ms 内返回的请求不显示，避免页面切换、缓存命中时闪烁
- **先释放再提示**：请求结束先关闭 loading 再 `uni.showToast`，避免 toast 被 `hideLoading` 一并关掉
- **异常兜底**：401 跳登录页、App 退到后台时会 `forceCloseLoading()` 清空计数
- 上传、下载请求同样支持 `meta.loading`；刷新 token 请求不走全局 loading

非请求类异步任务用 `withLoading` 包裹，同样参与引用计数：

```ts
const { withLoading } = useLoading()

await withLoading(() => exportReport(), { title: '导出中...' })
```

示例页：`src/pages/example/loading/index.vue`

### 全局错误处理与 Sentry

全局错误处理入口在 `src/main.ts` 和 `src/App.vue`：

- `src/main.ts` 调用 `installVueErrorHandler(app)`，用于捕获 Vue 组件运行时错误。
- `src/App.vue` 调用 `useGlobalErrorHandling()`，用于捕获 uni-app 的 `onError` 和 `onUnhandledRejection`。

错误会统一进入 `src/utils/global-error-reporting.ts`，再根据运行时配置决定只打印日志，还是远程上报：

- 开发环境默认只输出到控制台。
- 生产环境下，`VITE_ENABLE_ERROR_REPORT` 不为 `false` 且配置了上报地址时才会上报。
- 同时配置 `VITE_SENTRY_DSN` 和 `VITE_ERROR_REPORT_URL` 时，优先使用 Sentry。

生产环境启用 Sentry：

```env
VITE_ENABLE_ERROR_REPORT = true
VITE_SENTRY_DSN = 'https://public@example.ingest.sentry.io/42'
VITE_SENTRY_RELEASE = 'uni-starter@0.1.0'
```

如果不用 Sentry，也可以配置自定义接口：

```env
VITE_ENABLE_ERROR_REPORT = true
VITE_ERROR_REPORT_URL = 'https://example.com/api/client-errors'
```

当前 Sentry 接入没有额外引入 `@sentry/vue` SDK，而是通过 `uni.request` 发送 Sentry Envelope，适合小程序、H5、App 共用同一套上报逻辑。

### 注意事项

- 静态图片放在 `src/static/`（图片目录已配置 `@img` 别名）；项目默认不包含 `public/`，如某些嵌套 H5 需要在站点根目录放置文件，再按需创建 `public/`
- 自动导入范围：`src/composables`、`src/stores`、`src/utils` 下通过 `export` 导出的内容（配置见 `vite.config.ts` 的 `AutoImport.dirs`）
- 组件库使用 Wot UI（`@wot-ui/ui`），easycom 前缀为 `wd-`
- 环境变量配置在 `.env` 和 `.env.*` 文件
- 主包与分包目录在 `vite.config.ts` 的 `UniPages({ dir, subPackages })` 中配置；`pages.config.ts` 维护 `globalStyle`、`easycom` 与 `tabBar`，`manifest.config.ts` 生成 `manifest.json`；生成文件不要手动编辑
- 如果自动格式化 eslint 插件没生效。请安装依赖后重启 vscode
- 如果 ts 服务出现异常，请使用 ctrl + shift + p 然后输入 ts server restart，或者重启 vscode
- 如果对 tabbar 有严格要求，可以把 custom 移除，使用原生的
- Pinia 持久化通过 `pinia-plugin-persistedstate` 实现（在 `src/stores/index.ts` 统一注入 `uni.getStorageSync` / `uni.setStorageSync`，在 store 中配置 `persist`）

### 项目结构

```text
.
├── src/
│   ├── apis/          # 业务接口（复用 src/utils/http.ts 的 http 实例）
│   ├── common/        # 常量与枚举
│   ├── components/    # 自定义组件（自动引入，清单见 src/components/README.md）
│   ├── composables/   # 组合式函数（自动导入）
│   ├── layouts/       # 布局组件
│   ├── mocks/         # 未配置后端时的 mock 适配器
│   ├── pages/
│   │   ├── main/      # 主包页面（首页、发现、消息、我的、登录）
│   │   ├── business/  # 业务分包（about、agreement、favorites、search、service、settings、webview）
│   │   └── example/   # 示例中心独立分包（生产环境由 VITE_ENABLE_EXAMPLE=false 排除）
│   ├── router/        # uni-mini-router 路由配置
│   ├── static/        # 静态资源（images、tabs）
│   ├── stores/        # Pinia 状态管理（自动导入）
│   ├── styles/        # 全局 SCSS
│   ├── tabbar/        # 自定义 TabBar
│   ├── types/         # 类型声明（部分类型文件由插件生成）
│   ├── utils/         # 工具函数（自动导入）
│   ├── App.vue / App.ku.vue
│   └── main.ts
├── manifest.config.ts # manifest.json 生成配置
├── pages.config.ts    # 全局页面、easycom、tabBar 配置
├── vite.config.ts     # Vite 与 uni-app 插件、主包/分包目录配置
├── uno.config.ts      # UnoCSS 配置
├── eslint.config.mjs
├── stylelint.config.mjs
├── worma.config.js
└── package.json
```

## 🤝 贡献

## 📄 开源协议

完全免费开源

[MIT © 2025-present, Joet桀](./LICENSE)

## 😄 维护者

[Joet桀](https://gitee.com/joetoo_admin)

## 🤔 如何贡献

非常欢迎您的加入！[提一个 Issue](https://github.com/zoexml/uni-starter/issues) 或者提交一个 `Pull Request`

**Pull Request:**

1. `Fork` 代码到自己的项目下，不要直接在仓库下建分支
2. 请基于 `main` 分支创建功能分支后提交 `PR`
3. 提交 `PR` 前请 `rebase`，确保 `commit` 记录的整洁
4. `commit` 信息遵循 Conventional Commits：`type(scope): 描述信息`，`scope` 可按模块填写，`type` 使用下方规范中的一种
5. 示例：`fix(app): 修复验证码回填异常`
6. 可以使用项目中的 `pnpm commit` 辅助填写提交信息，并会经由 commitlint 校验
7. 等待作者 `review` 通过后，即可合并

## ⌛ Git 提交规范

- `feat` 新增功能
- `fix` 修复 bug
- `docs` 文档变更
- `style` 代码格式（不改变代码逻辑）
- `refactor` 代码重构（不新增功能或修复 bug）
- `perf` 性能优化
- `test` 测试相关
- `build` 构建流程或依赖变更
- `ci` CI 配置
- `chore` 构建/工程依赖/工具调整
- `revert` 回退提交
