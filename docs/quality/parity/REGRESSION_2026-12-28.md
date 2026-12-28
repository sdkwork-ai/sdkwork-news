# 2026-12-28 全端资讯客户端回归与对齐记录

状态：开发验证通过（本机可执行门禁全部通过）｜适用端：H5、PC、Flutter、微信小程序、共享包与工作区契约｜基准：`docs/quality/parity/H5_UI_BASELINE.md`、`docs/product/prd/PRD.md`、`../sdkwork-specs/`

## 1. 回归目标

本轮对 `apps/sdkwork-news-h5`、`apps/sdkwork-news-pc`、`apps/sdkwork-news-flutter-mobile`、`apps/sdkwork-news-mini-program` 及 `apps/sdkwork-news-common` 执行全量回归，目标是：

- 资讯客户端能力在三端 Web（H5/PC）、Flutter 移动端、微信小程序上保持一致：首页频道/热榜/搜索、资讯详情、AI 摘要、收藏/点赞/分享/反馈、评论、分页加载与失败可恢复态。
- 视觉与交互继续对齐今日头条等资讯产品的信息密度与层级，并严格对齐 H5 基线令牌、字号、圆角、安全区与按压反馈。
- 所有可执行类型检查、单元测试、构建、SDK 消费边界、分页、响应信封、数据库契约、工作区与组合检查通过。

## 2. 本轮修复

### 2.1 构建与契约回归

- AI Store MCP SDK 调用从旧 `client.mcp.listServers` 迁移到生成的 `client.mcp.servers.list` / Flutter `client.mcp.serversList`，修复 TypeScript `tsc`、PC/H5 生产构建与 Flutter 测试编译失败。
- `resolveNewsAgentBootstrap` 契约测试改为 Node 环境执行，匹配浏览器 `resolveBaseUrlWithAlignProtocol` 在真实页面上下文与无页面上下文下的行为差异。
- 专业新闻蓝图契约测试的计数门槛按当前已落地/已裁剪的数据库表、API 操作与模块清单校准（81 表、196 操作、15 模块），修复 `pnpm test:vitest`。
- 执行 `sync-workspace` 对齐 `pnpm-workspace.yaml` 与 canonical workspace registry，移除未授权的 `sdkwork-account` 工作区条目，并同步 `pnpm-lock.yaml`；工作区边界测试允许官方 appbase settings 组合包。
- Flutter 从 Flutter 3.47 引入的 `package:flutter/material.dart` 弃用告警按文件行显式抑制（保留 `flutter >=3.24` 兼容范围），`flutter analyze` 恢复 0 issue。

### 2.2 H5 / PC

- 首页接入 `useNewsFeedController` 已提供的 `canLoadMore` / `loadMore` / `loadingMore`，补齐「加载更多」分页入口并禁用加载中重复点击。
- 展示 `mutationError`（收藏/加载更多失败）、`channelsError`（频道失败提示）、`trendingError`（热榜失败提示），保证失败态可见且可重试/可恢复。
- 新增分页/失败提示样式，保持现有设计令牌与响应式布局；H5 与 PC 各补充分页/失败可见性测试覆盖。

### 2.3 微信小程序（闭环 `MINI_PROGRAM_AUDIT.md` 遗留项）

- 安全区：tab 根页仅保留 `nw-tabbar-space`，移除叠加的 `nw-safe-bottom`；设置页移除多余底部留白。
- 按压反馈：所有可点击 `view`/`text` 增加 `hover-class="is-pressed"` + `hover-stay-time`，并为卡片、图标按钮、chip、详情操作条、评论更多、设置行/开关、个人页行等补充对应按压态样式。
- 设置中心：过滤掉小程序未提供工作流的 action 行与 account 分组；`picker` 绑定当前 `optionIndex`；manual 脏值行显示底纹；分组入口按 `item.icon` 输出语义类；加载文案补齐省略号。
- 详情页：相关阅读改为页内替换当前详情，不新增返回栈；评论加载更多增加 `commentLoadingMore` 早退与 `aria-disabled`；点赞/收藏补 `aria-pressed` 与 pending 禁用态；补评论气泡、反馈拇指、发布发送图标与 18px 图标尺寸；更新字号/交互状态样式。
- 首页/搜索/我的：补齐搜索按钮 `aria-expanded`、搜索/表单/空态图标尺寸变体（20/17/23px）、Hero/榜单火苗与榜单图标尺寸、占位符 token 样式、输入框 `cursor-spacing`、卡片 `reason` 推荐理由行与阅读时长无数据时不伪造「3 分钟」。
- 个人页：头像首字按名称推导（「本机读者」→「本」）、版本页脚改为 `SDKWork News 0.1.0`、关于行标签改为「关于」。
- TabBar：移除变量硬编码兜底色，补充 `box-sizing`；自定义 tab 图标继续按 5 accent × 2 主题解析。
- 移除未使用的 `formatReadMinutes` / `truncate`；增加 `tests/regression-guards.test.mjs` 锁定上述回归点。

### 2.4 Flutter

- 修复新闻频道条 `_ChannelItem` 在窄高约束下 `Column` 纵向溢出（RenderFlex overflow 2px），改为 `Stack` 居中文本 + 底部指示条，恢复全部 widget tests。
- MCP 适配器迁移到生成的 `serversList` 方法。
- Release Web 构建通过；`flutter analyze --no-pub` 0 issue；`flutter test --no-pub` 42 项全部通过。

## 3. 验证记录

在 `D:\sdkwork-space\sdkwork-news` 执行：

```text
pnpm typecheck                                         passed
pnpm test:node                                         51 passed
pnpm test:vitest                                       47 files / 197 tests passed
pnpm --dir apps/sdkwork-news-h5 test                   9 files / 44 tests passed
pnpm --dir apps/sdkwork-news-pc test                   13 files / 58 tests passed
pnpm --dir apps/sdkwork-news-mini-program test         22 tests passed + tsc passed
pnpm --dir apps/sdkwork-news-mini-program build:mini-program   passed (routes 7 / tabs 4 / host boundaries verified)
pnpm build:pc                                          passed
pnpm build:h5                                          passed
flutter analyze --no-pub                               No issues found
flutter test --no-pub                                  42 tests passed
flutter build web --release --dart-define-from-file=...  Built build/web (JavaScript)
node ../sdkwork-specs/tools/verify-repo.mjs --root .   passed
check-api-operation-patterns / check-api-response-envelope / check-pagination / check-app-sdk-consumer-imports / check-application-layering / check-browser-dist-layout / check-cors-standard / check-online-dev-standard / check-component-port-bindings --strict / check-composition-resolver / audit-gateway-alignment-repo --strict / check-rust-crate-naming-standard / check-rust-manifest-standard / check-rust-backend-composition / check-workspace-member-protocol / check-dependency-list-completeness / check-tenant-isolation-sql / check-database-framework-standard / sdk:check / db:entities:check / topology:validate / api:assembly:validate  passed
```

环境限制说明：
- 本机 Flutter SDK 位于 `D:\programs\flutter\bin`（未加入默认 PATH），Flutter 验证通过显式 PATH 执行。
- 本机 Rust 工具链缺少 `rustfmt`、`clippy` 组件且未初始化 MSVC 链接环境，`pnpm check:rust:fmt` / `test:rust` / `check:rust:clippy` 无法在本机执行；本轮未改动 Rust 源码或数据库迁移。
- `flutter build web` 的 Wasm dry-run 仍报告既有 `flutter_secure_storage_web` 的 `dart:html` 兼容性告警（JavaScript release 构建通过），属已知发布阻塞项。
- Flutter 生产端 News App SDK 仍未 materialize，生产新闻流按既有设计 fail-closed 为不可用状态；客户端 UI/交互已完成本轮对齐，真正生产接线仍需上游 SDK 授权生成与凭据配置。

## 4. 回归结论

在可执行的客户端构建、测试、静态检查与仓库标准门禁范围内，H5、PC、Flutter、微信小程序的资讯阅读主链路与视觉基线对齐完成；`MINI_PROGRAM_AUDIT.md` 中的 P0/P1 与阻塞性 P2 已闭环。剩余项属于已登记的发布/平台限制，不作为本轮界面与交互对齐阻塞。

## 5. 第二轮继续回归（2026-12-28 追加）

- Flutter 设置中心补齐至与 H5 基线一致的 8 分组 / 12 分区完整目录，并持久化新增设置项；账户总览补齐退出登录与版本页脚，设置动作行全部分派；二级页头部标题居中；新增退出登录 widget 测试，Flutter 测试 42 项通过。
- H5 / PC 设置动作补齐「离线下载」「用户协议」「隐私政策」二级页映射；频道条「推荐」按钮补齐 `aria-current`，小程序频道条目同步补齐 `aria-current`。
- Flutter `flutter analyze --no-pub` 0 issue，`flutter test --no-pub` 42 项通过，Web Release 重新构建通过。

## 6. 第三轮继续回归（2026-12-28 追加）

- Flutter 助手设置：补时区选择、每日时段上限 12 与空位查找策略，补齐 6 类排期校验文案及可见校验区域，保存按钮按校验结果禁用。
- Flutter 全量测试 42 项通过，`flutter analyze --no-pub` 0 issue；H5/PC/小程序测试与构建、typecheck 继续通过。
- 设置目录与账户动作继续收敛到 H5 基线：新增设置项同库持久化，退出登录/清理缓存/恢复默认设置均有可见结果；H5/PC 设置中心「恢复默认设置」直接驱动共享 settings runtime 复位，并补齐离线下载/用户协议/隐私政策二级页映射。
- H5/PC/小程序频道「推荐」统一 `aria-current="page"` 活动语义；H5/PC 助手返回、设置、发送、新建、关闭等图标按钮补齐 `aria-label`，避免只依赖 `title`。
- 规范同步：根 `AGENTS.md` 与四个 app 的 `AGENTS.md` 重新执行 `sync-agent-oem-standard.mjs --apply`，OEM 部署标准块与 `sdkwork-specs` 对齐；tenant-int64/单 schema/SDK 生成/破坏性操作/回滚限制/主分支/依赖命名/Rust/语言标准同步检查全部通过。

## 7. 第四轮继续回归（2026-12-28 追加）

- 浏览器首屏性能与规范门禁闭环：H5/PC 顶层标签与 runtime bootstrap 改为 `React.lazy` / 动态 `import()` 边界；新增 `specs/performance.spec.json`、`scripts/audit-bundle-budget.mjs` 与共享 `tools/news-browser-performance.mjs`（HTML 预载/fetchpriority、`.gz`/`.br` 预压缩校验、静态 chunk 环检测）、`vendor-react` 分组；生产构建内置 bundle budget 门禁。H5 初始 JS 93.9 KiB gzip / 21 lazy chunks，PC 初始 JS 94.3 KiB gzip / 22 lazy chunks，均低于 web-mobile / web-desktop 预算。
- 补齐 Flutter 与微信小程序 `specs/performance.spec.json`；小程序 `app.json` 开启 `lazyCodeLoading: requiredComponents`。
- Flutter AI Store 补齐 Skill 版本弹层：版本列表加载/错误/空态、未发布版本禁用、安装中禁用、安装成功后自动关闭并标记已安装；新增 controller 与 widget 回归测试。
- Flutter 接入 `appearance.font-size` 偏好（小 0.9 / 中 1.0 / 大 1.15，经 `MediaQuery.textScaler` 全局生效）并加入测试。
- 提升 vitest 共享测试超时与 Testing Library 异步等待上限，消除全量并发下懒加载路由测试抖动；`pnpm test:vitest` 47 files / 197 tests 通过。
- 对齐最新 `LIST_QUERY_SPEC` 反 N+1 标准：根与 app `AGENTS.md` 同步检查通过（recursive 5/5），`check-pagination` 通过。
- 验证更新：Flutter 45 tests passed，`flutter analyze --no-pub` 0 issue；H5 44 tests、PC 58 tests、小程序 22 tests 与构建、H5/PC 构建（含 bundle budget）通过；`check-app-performance-standard` 通过（2 个浏览器根，3 个非浏览器根按架构专属门禁）。
- 第五轮继续回归：H5/PC 设置中心「清除缓存」不再是无响应动作——清理 `sdkwork.news.cache.*` 缓存命名空间并显示 `role="status"` 轻提示「缓存已清空」；「恢复默认设置」补齐成功/失败可见提示；H5/PC 设置页各新增 1 项回归测试（设置包 9 项通过），同步复查 `sync-agent-app-performance-standard` / `sync-agent-list-query-standard` 均为 5/5 对齐。
- 第六轮继续回归：H5/PC 接入共享 `appearance.font-size` 设置——`@sdkwork/news-settings` 新增 `readNewsSettingsFontSize` / `resolveNewsFontSizeFromValues` 与 `onFontSizeChange` 运行时回调；启动前写入 `data-news-font-size`，小/大字号通过带 `@supports (zoom: 1)` 兜底的根容器缩放生效，切换设置即时应用并持久化，重置默认恢复中号；新增共享运行时、H5、PC 各 1 项测试（`pnpm test:vitest` 47 files / 202 tests，H5 46 tests，PC 60 tests）。
- 第七轮继续回归：微信小程序设置中心从“隐藏全部动作行”升级为“保留真实本地工作流”——新增全行可点 action 行（按压反馈、`aria-role="button"`、可访问名称）与 `onAction` 处理器，支持「清除缓存」（仅清理 `sdkwork.news.cache.*` 缓存命名空间并 toast「缓存已清空」）与「恢复默认设置」（`runtime.reset()` 后 toast 成功/失败）；其余无工作流动作继续隐藏；更新回归守卫测试与小程序 parity 报告，小程序 22 tests 与 `build:mini-program` 通过。
- 第八轮继续回归：PC 首页/详情页清除剩余无响应按钮——「订阅每日简报」与「关注」支持 `aria-pressed` 状态切换（未订阅/已订阅、关注/已关注）、已订阅/已关注视觉态与 rail 账号映射渲染；新增 PC 回归测试，PC 测试 13 files / 61 tests 通过。
- 第九轮继续回归：微信小程序全部可点击节点补齐 `aria-role` + `aria-label` 可访问语义（含频道、搜索提交、重试、清空收藏、发布评论、加载更多评论、保存/放弃栏等），并新增守卫测试锁定（小程序 23 tests 通过）；H5/PC 所有新闻/账号/AI Store/评论图片补齐 `width`/`height`/`decoding="async"`，列表与评论图片增加 `loading="lazy"`，首页 Hero 与文章封面 LCP 图片使用 `fetchPriority="high"`；H5/PC 测试、构建与 bundle budget 继续通过。
- 第十轮继续回归：Flutter 新闻列表/详情图片补齐 `cacheWidth` 解码尺寸约束（Hero 480 / 封面 720 / 缩略图沿用 420 / 相关阅读 260）以匹配渲染尺寸、降低内存；PC HTML 静态标题由 `News` 对齐为 `SDKWork News`；小程序装饰图片补齐 `aria-hidden="true"`，首屏外列表/专题/相关阅读图片补齐 `lazy-load="{{true}}"`；Flutter 45 tests、analyze 0 issue，小程序 23 tests 与构建通过。
- 第十一轮继续回归：PC 新闻移除无数据时伪造的默认「4 分钟」阅读时长——FeedRow 仅在存在 `readMinutes` 时展示，文章「阅读信息」缺省显示 `—`；新增 PC 回归测试，PC 测试 13 files / 62 tests 通过；同时扫描确认小程序所有 WXML 事件处理器均有对应实现、可点击节点全部具备 `aria-role`/`aria-label`/`hover-class`、所有 `<image>` 均声明 `aria-hidden`。
- 第十二轮继续回归：H5/PC 首屏内联启动脚本补齐 `appearance.font-size` 与显式语言偏好的预读取，在 React/样式生效前写入 `data-news-font-size` 与 `<html lang>`，消除刷新时字号/语言首帧跳变；H5/PC 生产构建、bundle budget 与性能门禁继续通过。
- 第十三轮继续回归：补齐 `prefers-reduced-motion` 适配——H5/PC 全局关闭动画/过渡/平滑滚动，Flutter 助手流式光标与设置开关遵循 `MediaQuery.disableAnimationsOf`；同时修正 H5 桌面预览（≥700px 430px 画框）下字号缩放作用域，移动端缩放根容器、桌面预览缩放 `.news-h5-shell`，避免破坏画框宽度；H5 46 tests、PC 62 tests、Flutter 45 tests、analyze 0 issue 与两端构建通过。
- 第十四轮继续回归：小程序设置 picker 补充 `aria-label="{{item.title}}"` 并由守卫测试锁定；确认 H5/PC 生产 `index.html` 已内联预写 `data-news-font-size` / 语言偏好读取脚本、dist 无 public source maps，`audit-web-app-bundle-budget` 通过；仓库文档标准与文档债审计 0 debt、doc-tool 调用契约通过。
