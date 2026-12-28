# 微信小程序对齐 H5 UI 基线报告

状态：已实施并通过本地验证｜实施范围：`apps/sdkwork-news-mini-program`（唯一改动目录）｜基准：`docs/quality/parity/H5_UI_BASELINE.md`（只读，未修改）｜基准代码：`apps/sdkwork-news-h5`

## 0. 结论摘要

- 设计令牌：在 `packages/sdkwork-news-mp-commons/src/theme.ts` 建立与 H5 同名的 `--nw-*` 令牌表（light/dark 全量 47 项 + 5 套 accent × 10 项 × 两主题），由 `src/app.wxss` 以 CSS 变量承载（`page` 默认 light+blue，`.nw-theme-dark`，5 组 light accent，5 组 `.nw-theme-dark.nw-accent-*` 组合）。10 组主题/配色组合全部可切换。
- 主题解析：`src/bootstrap/chrome.ts` 复用 `@sdkwork/news-settings` 的 `readNewsSettingsTheme`（同一存储键与信封，等同设置页既有 runtime 约定），`appearance=system` 时跟随 `wx.onThemeChange`；每个页面根节点携带 `themeClass`/`accentClass`，并在 `onShow` 重新解析，切换即时生效。
- 底部导航：改为自定义 tabBar（`src/custom-tab-bar/`），几何/配色/三重选中信号按 §3.1；`app.json` 的 `tabBar.custom=true` 并保留 4 项 list 与图标对，`tests/route-projection.test.mjs` 的图标成对校验继续通过。
- 页面：首页、资讯详情、搜索、热榜、专题、我的、设置全部按基准章节重排；所有页面 wxss 已无旧红/绿硬编码色（`#e63b2e`、`#f4f5f2`、`#171b18` 等），仅保留基准允许的深底白蒙层（`#ffffffc4`、`#ffffff9e`、`#ffffff12`）。
- 补齐 H5 自身缺口（§6.4）：首页分页与失败提示、收藏失败可见提示、热榜失败提示、提交搜索后收起表单、评论/点赞/删除失败可见提示。
- 验证：`typecheck`、`test`、`build:mini-program`（含 `verify-config` 的主机边界校验）全部通过；顺带修复了改造前就存在的 `build:mini-program` 失败（设置页在 `src/pages/**` 内直接使用 `wx.*`）。

## 1. 实现总览

### 1.1 令牌与承载

| 项 | 实现位置 | 说明 |
| --- | --- | --- |
| 令牌表（唯一作者源） | `packages/sdkwork-news-mp-commons/src/theme.ts` | `NEWS_MP_LIGHT_TOKENS`、`NEWS_MP_DARK_TOKENS`、`NEWS_MP_ACCENT_TOKENS`（blue/cyan/violet/emerald/amber × light/dark）、`NEWS_MP_RADII`（§3.0 九档）、`NEWS_MP_ACCENTS` |
| 令牌解析 | 同上 | `newsMpAccent`（兜底 `blue`）、`newsMpAppearance`（兜底 `system`）、`resolveNewsMpTheme`、`resolveNewsMpThemeState`、`newsMpThemeClass`/`newsMpAccentClass`、`newsMpCanvasColor` |
| CSS 承载 | `src/app.wxss` | `page` 默认 light+blue；`.nw-theme-dark`；`.nw-accent-{5}`；`.nw-theme-dark.nw-accent-{5}`；UI kit（页头、状态、卡片、热榜、图标原语） |
| 一致性守卫 | `tests/design-tokens.test.mjs` | 令牌表里每个 `--nw-*` 名与值必须在 `app.wxss` 中真实出现；light/dark 关键值逐值断言；dark `accent-solid` 与 light 同色（blue 例外）；旧品牌色零容忍 |
| 主题投影守卫 | `tests/theme-projection.test.mjs` | 每个页面根节点绑定 `themeClass`/`accentClass`、每页调用主题助手、tabBar 为 custom 且 4 项文案/顺序不变、tab 页同步 selected、tab 组件存在 |

H5 实际未引用的令牌（`accent-solid-hover`、`on-accent`、`accent-on-deep`、`success-soft`、`shadow-color-soft`、`danger-line`）仍然按 §1.2 全量入表，但不据此新增组件或 hover 态。

### 1.2 主题解析链

```
wx storage ──(chrome.ts 字符串适配器)──> readNewsSettingsTheme()  ──> {accent, appearance}
                                                    │
appearance === "system" ? (getAppBaseInfo().theme === "dark") : appearance
                                                    │
                     resolveNewsMpThemeState() ──> themeClass / accentClass / canvas 色
                                                    │
         page.setData({themeClass, accentClass}) + wx.setBackgroundColor(canvas)
```

- 设置页通过 `createNewsSettingsRuntime({ onThemeChange })` 把切换结果直接回灌给当前页（`applyNewsThemeInput`），不等落盘；其它页在 `onShow` 重新读存储，回到页面即最新。
- `wx.onThemeChange` 只注册一次，向所有已挂载页面与 tabBar 广播；`appearance` 为手动时 `resolveNewsMpTheme` 忽略系统值，等价于基线“仅 system 注册监听”。
- 无闪白/闪黑：`app.json` 的 `window.backgroundColor`/`backgroundColorTop|Bottom` 与 `page` 默认背景均为 `#f3f6fc`，`wx.setBackgroundColor` 在首帧前同步窗口底色；深色首帧仍可能有一帧浅色（见 §5 风险 R1）。
- 每页状态栏占位使用宿主 `statusBarHeight`（custom navigation），玻璃头把状态栏一并包住；顶部右侧动作通过 `readCapsuleRightInset()`（胶囊按钮左侧留白）避让系统胶囊。

### 1.3 单位与图标策略

- 新样式统一使用 **px**（微信运行时可用的逻辑像素），以复现 H5 的绝对尺寸（§1.1⑦ 关键尺寸为 px）；旧实现的 `rpx` 会随屏幕宽度放大，无法对齐。宽屏机型不做等比放大（与 H5 430px 画框的“真机永远 100%”一致）。
- 图标为 L3 允许项（§6.1 L3②）：tabBar 保留现有 PNG 实心/描边对；界面内采用 CSS 原语（放大镜、关闭、返回、chevron、书签、火苗）与文本字形（`♥/♡`、`↗`、`✦`、`#`、`Aa`），语义与基准一致，字形不逐像素相同。

## 2. 逐屏对照表

### 2.1 全局与令牌

| 基准章节 | 要求 | 实现位置 | 状态 |
| --- | --- | --- | --- |
| §1.1 | 根元素主题属性、`color-scheme`、`meta[theme-color]` 等价物 | `src/bootstrap/chrome.ts`（`setBackgroundColor` + `color-scheme`）、`src/app.wxss` | 已实现（无 `meta`，以窗口底色等价） |
| §1.2 | 令牌全量 light/dark | `packages/sdkwork-news-mp-commons/src/theme.ts`、`src/app.wxss` | 已实现，逐值一致 |
| §1.3 | 5 套 accent、dark solid 与 light 同色 | 同上 | 已实现，测试断言 |
| §1.4 | 默认 blue/system、system 解析与跟随 | `theme.ts`、`chrome.ts` | 已实现 |
| §2.1 | 字体栈、`box-sizing`、按钮字体继承、焦点环 | `src/app.wxss`（`page`/`button`/`view,text,…` 复位） | 已实现；`outline` 焦点环在触屏端无对应交互，未加 |
| §2.2 | 字号层级 | 各页 wxss（详情 25/800/1.38/-0.6；Hero 21/800；分区 17/800；卡片 15/700/1.46；正文 16/1.92、大字号 18/2；评论 13/1.7；tab 10） | 已实现 |
| §2.3 | 页面容器、滚动 | 页面级滚动 + `min-height:100vh`；隐藏滚动条 | 已实现（无 430px 桌面画框，见 §3 偏差 D11） |
| §2.4 | 安全区矩阵 | 逐处 `constant()`+`env()` 双写 | 已实现（tab 58+safe、操作条 54+safe、详情 70+safe、设置保存条 10+safe） |

### 2.2 底部导航（§3.1）

| 基准要求 | 实现 | 状态 |
| --- | --- | --- |
| 自定义 4 项、顺序固定 | `src/custom-tab-bar/{index.ts,wxml,wxss,json}`；`NEWS_MINI_PROGRAM_TABS`（首页/热榜/专题/我的） | 已实现（集合差异见 D1） |
| 高 `58px+safe`、`padding:3px 8px env()` | 同左 | 已实现 |
| 玻璃底 + 1px 上边 + `blur(16px)` | `--nw-surface-glass` + `backdrop-filter` | 已实现 |
| 10px 标签、未选中 `--nw-faint`、选中 `--nw-accent` | 同左 | 已实现 |
| 选中填充图标 | `-active.png` 实心对 | 已实现 |
| 选中右上 5px 光点 + `0 0 8px glow` | `.tabbar__item.is-active .tabbar__icon::after` | 已实现（未降级） |
| 二级页隐藏 tab 栏 | 小程序原生：非 tab 页（搜索/详情/设置）不渲染 tabBar | 已实现 |
| `aria-current` | WXML 无 `aria-current`，用 `aria-role`+`aria-label`，视觉保留三重信号 | 部分（见 D17） |

### 2.3 首页（§3.2–3.11、§4.2）

| 区段 | 基准要点 | 实现位置 | 状态 |
| --- | --- | --- | --- |
| 顶栏 §3.2 | sticky 58、品牌 mark 32/8 + 17/800 名 + 10px 日期、36 圆搜索钮、`Search`/`X` | `src/pages/feed/index.wxml|wxss`（`.nw-appbar`、`.feed-search__*`） | 已实现 |
| 搜索表单 §3.3 | 9/12 padding、36 输入（radius 18、边 `--nw-line`、底 `--nw-bg`、13px）、34 提交（accent-solid、12/700）、占位与 autoFocus | 同上 | 已实现；提交后收起（§6.4 补齐） |
| 频道条 §3.4 | sticky 紧随顶栏、44 高、18 gap、选中 15/800 + 3px 指示条、推荐/热榜/6 频道兜底 | `feed-channels`；兜底 `FALLBACK_CHANNELS` | 已实现 |
| 查询条 §3.11 | `“{query}”的搜索结果` + 「清除」 | `.nw-query` | 已实现 |
| 四态 §3.10 | loading/unavailable/error/empty 文案与 role | `.nw-state` 四分支 | 已实现 |
| Hero §3.5 | 1.55 比例、10 圆角、deep 底、kicker+标题+摘要+来源/时间脚注、无图渐变+首字水印 | `.feed-hero*` | 已实现（kicker 火苗为 CSS 原语） |
| 话题 chips §3.6 | 28 高、14 圆角、1px 边、11px、`#` 前缀、5 固定词 | `.nw-chips`/`.nw-chip` | 已实现 |
| 分区标题 §3.7 | 17/800 + 实时更新脉冲点 + `{n} 条` | `.nw-section-heading*` | 已实现 |
| 资讯卡片 §3.8 | 14 padding、10/11/15/9 字号、3 行标题、2 行摘要、104×78 缩略图、首条大图变体、分类着色 | `.nw-card*` | 已实现 |
| 收藏按钮 §3.8 | 28×26、独立点击、`stopPropagation`、pending 旋转环、选中填充 accent | `catchtap="toggleFavorite"` + `.nw-card__fav` | 已实现；失败内联提示（§6.4） |
| 热榜内联 §3.9 | 今日热榜卡、1–3 名变色、空态文案、`Flame` 收尾 | `showRanking` 分支 + `.nw-ranking*` | 已实现 |
| 加载更多 §6.4 | 加载更多/到底提示/失败提示 | `onReachBottom` + `.feed-more` + `更多新闻加载失败，请重试` | 已实现 |
| §4.2 交互 | 搜索开关、提交、清除、频道、推荐、热榜、chip、卡片、收藏 | 页面方法同名一一对应 | 已实现（提交收起见 D5） |

### 2.4 资讯详情（§3.12–3.15、§4.3、§4.4）

| 区段 | 基准要点 | 实现位置 | 状态 |
| --- | --- | --- | --- |
| 头部 §3.12 | 52 高、4/8 padding、glass+blur(14)、返回/「资讯详情」/分享/点赞(+计数)/收藏、36 圆、选中 accent | `src/subpackages/news/pages/article/index.wxml|wxss` | 已实现 |
| 封面/头部内容 §3.13 | 封面 max-height 260、kicker 10px、标题 25/800/-0.6/1.38、作者行 31 圆头像 + 11px 名 + 9px 副行 + A+/A- | 同左 | 已实现 |
| AI 摘要 §3.13 | 16/18 外边距、1px 边、8 圆角、accent-soft→surface 渐变、Sparkles+12/800+「AI 生成」角标、13/600/1.72 正文、要点 4px 圆点 11/1.65 | `.detail-ai*` | 已实现 |
| 正文 §3.13 | 6/18 padding、段落 16/1.92 两端对齐、大字号 18/2 | `.detail-body*`、`.is-large` | 已实现（只改正文） |
| 摘要兜底 §3.13 | 仅摘要时 12px 说明块 | `showSummaryOnly` | 已实现 |
| 标签 §3.13 | 20/18、5×9、12 圆角、`--nw-bg`、10px | `.detail-tags` | 已实现 |
| 反馈 §3.13 | 22/18、16 padding、8 圆角、H2 14 + 10px 副行、34 高 17 圆角两个按钮、结果行 10px accent 且 role 随成败 | `.detail-feedback*` | 已实现（成功/失败/分享失败共用结果行） |
| 相关阅读 §3.13 | 15px 标题、12 行、分类 9/700、13/650、10px 两行、82×62 配图 | `.detail-related*` | 已实现（数据见 D8）；失败行 `相关新闻暂不可用` |
| 操作条 §3.14 | fixed、4 列、54+safe、glass+blur(16)、首列 accent、收藏/分享/Aa 文案 | `.detail-actionbar` | 已实现 |
| 底部预留 §2.4 | 70+safe | `.detail-page` | 已实现 |
| 评论 §3.15 | 26/18+18 上边、头部 17 圆点+H2 16/800+计数徽标+9px 提示、输入卡 13 padding/9 圆角、textarea 64/12/1.6、`{len}/300` + 30 高发布、评论行 14 padding/30 圆头像/13/1.7、点赞/回复/删除、查看更多 36 高 18 圆角、错误行 danger | `.detail-comments`、`.composer*`、`.comment*`、`.comments-more`、`.comments-error` | 已实现 |
| §4.3 交互 | 点赞/收藏/分享（含失败文案）/字号/反馈三态/相关阅读/详情失败重试 | 页面方法 | 已实现（分享见 D4） |
| §4.4 交互 | 实时计数、发布成功头插、回复目标、点赞、删除自己的、加载更多 | 同上 | 已实现（动作失败文案见 D10） |

### 2.5 搜索页

| 基准要点 | 实现位置 | 状态 |
| --- | --- | --- |
| H5 搜索表单（36/18 圆角输入 + 34/17 圆角提交 + 占位 + 13px） | `src/pages/search/*`（`.search-bar*`） | 已实现 |
| 查询条 `“{query}”的搜索结果` + 「清除」 | `.nw-query` | 已实现 |
| 结果分区标题（`“{query}”的结果` + 实时更新 + N 条） | `.nw-section-heading` | 已实现 |
| 四态（loading/unavailable/error/empty） | 四分支，复用 `.nw-state` | 已实现 |
| 结果卡片与收藏（含失败提示） | 复用 `.nw-card`/`.nw-feed` | 已实现 |
| 清除动作 | `clear()` 清空输入与结果回到推荐态 | 已实现 |
| 预搜索推荐词 | 「大家都在搜」chips（保留既有本地入口） | 保留（非基准项） |

### 2.6 热榜页（§3.9）

| 基准要点 | 实现位置 | 状态 |
| --- | --- | --- |
| 卡容器 12 margin/10 圆角/`--nw-surface` | `src/pages/ranking/*` | 已实现 |
| 头部 14 padding、H1 19/800、10px 副行、右侧 accent 图标 | `.nw-ranking__header` | 已实现 |
| 行 13/14、序号 20 宽 Georgia 700 14/1、1–3 名 accent、标题 13/650/1.45、来源 9px、尾部火苗 | `.nw-ranking__row` 等 | 已实现 |
| 空态 `热榜正在聚合，请稍后刷新。` | `status === 'empty'` | 已实现 |
| 四态/重试 | loading/unavailable/error 分支 | 已实现 |

### 2.7 专题页

专题不是 H5 页面（H5 无专题 tab），按“令牌 + 卡片几何”重构，保持既有数据结构与导航：

| 项 | 实现 | 状态 |
| --- | --- | --- |
| 页头 22/800 + 11px 副行 | `.topics-header` | 已实现 |
| 双列 10 圆角深底卡、`--nw-overlay`/`--nw-hero-overlay` 蒙层、accent-solid 标签、on-deep 文本 | `.topics-card*` | 已实现 |
| 说明卡 | `.topics-note` | 已实现 |
| 点击进搜索（既有导航） | `openTopic` → `/pages/search/index?q=` | 保留 |

### 2.8 我的（§3.23、§4.7）

| 基准要点 | 实现位置 | 状态 |
| --- | --- | --- |
| 页头「我的」64+safe、22px | `src/pages/profile/*` | 已实现 |
| 资料行 104 高、56 圆角 7 头像、16px 名、10px 联系行、8px 身份、右 chevron | `.profile-row*` | 已实现（身份为本地态，见 D7） |
| 双卡 14/0/20、2 列、58 高、1px 边、6 圆角 | `.profile-cards`/`.profile-card` | 已实现（指标映射见 D7） |
| 分组 17 上边、h3 10px、行 49 高/0 11padding/28 图标盒/值 8px/chevron 15 | `.profile-group*` | 已实现 |
| 页脚版本 8px | `.profile-version` | 已实现 |
| §4.7 行点击打开二级页 | 我的收藏/兴趣 → 锚点滚动（`scrollMiniProgramPageTo`）；设置 → 设置页；关于 → 版本 toast | 已实现（无对应二级页的条目已删除，见 D7） |

### 2.9 设置（§3.25、§4.8）

| 基准要点 | 实现位置 | 状态 |
| --- | --- | --- |
| 继续走共享 `@sdkwork/settings-mini-program` 绑定 | `src/pages/settings/index.ts`（`createSdkworkMiniProgramSettingsBinding`） | 保留，未自绘第二套交互 |
| 头部 56、返回 40 圆、标题 18/700、副行 12/1.35、`--nw-line-soft` 下边 | `.settings-header*` | 已实现 |
| 主体 12/12/28、搜索 40 高 1px 边 10 圆角 | `.settings-body`/`.settings-search` | 已实现 |
| 分组 gap 18、组标题 12/600 muted、容器 12 圆角 surface | `.settings-group*` | 已实现 |
| 二级入口行 56 高、34 图标盒（accent-soft/accent）、标题 15/600、描述 12 省略、右 `›` 22 | `.settings-nav*` | 已实现 |
| 设置行 54 高、标题 15/600、描述 12/1.4、控件区 max 55% | `.settings-row*` | 已实现 |
| 开关 44×26、3 padding、20 滑块、`translateX(18px)`、150ms | `.settings-toggle*` | 已实现（自绘控件，交互仍走绑定） |
| 选择行 14px 值 + chevron、选择弹层 | 原生 `picker`（平台 Sheet，L3⑥） | 已实现（形态差异见 D14） |
| 保存条 10/12+safe、上边 1px、42 高 9 圆角、`有未保存的更改`/`保存`/`放弃`/`正在保存…` | `.settings-savebar*` | 已实现 |
| 脏值圆点、加载/错误/空搜索文案 | `.settings-nav__dot`、`正在加载设置`、`无法加载设置`+重试、`没有匹配的设置` | 已实现 |
| §4.8 主题即时生效 | `onThemeChange` → `applyNewsThemeInput` | 已实现 |

## 3. 偏差清单

> 判定原则：L3 平台差异（§6.1）允许；与基准冲突时取“基准 + 平台能力”的合理折中并在此登记；每条给出替代信号。

| # | 基准条目 | 本端实现 | 原因 | 替代信号 |
| --- | --- | --- | --- | --- |
| D1 | §3.1 tab 为 首页/助手/精选/我的；§6.3 要求 tab 集合与顺序对齐 | 保留 首页/热榜/专题/我的 4 个 tab | 仓库内不存在助手与精选（AI Store）工作流、路由与数据；新增功能页超出本次“UI 对齐”范围，且会改路由集合（硬约束禁止） | 热榜/专题以 tab 承载；tab 几何、配色、三重选中信号全部按 §3.1；“助手/精选缺失”作为已知能力差异登记 |
| D2 | §3.9 热榜是首页内联态 | 首页仍有内联热榜（频道条「热榜」），同时保留独立 `pages/ranking` tab 页复用同一张热榜卡 | 既有 4 tab 结构不改；把热榜从 tab 删除会减少既有导航入口 | 两处共用 `toRankingRows` 与 `.nw-ranking*` 样式，行高/序号/1–3 名变色/空态文案一致；独立页无频道条上下文 |
| D3 | 图标来源 lucide，选中填充 `fill` | tab 用 PNG 实心/描边对；界面内用 CSS 原语与文本字形 | L3② 允许图标来源不同 | 语义等价（搜索/关闭/返回/收藏/点赞/分享/字号），选中=颜色+填充+光点 |
| D4 | §4.3 分享：`navigator.share`，失败「分享失败，请重试」 | 分享按钮复制「标题/摘要/—— SDKWork 头条」并 toast「分享文案已复制」；失败写入反馈结果行「分享失败，请重试」（role=alert）；同时保留 `onShareAppMessage` 供右上角菜单原生转发 | 小程序无法程序化唤起转发面板，原生转发也无失败回调（L3⑤） | 剪贴板成功 toast + 失败可见文案 + 原生转发 payload |
| D5 | §4.2 提交搜索后表单不收起（H5 缺陷，§6.4 建议各端主动收起） | 提交/点 chip 后收起搜索表单，查询条保留 | 按 §6.4 补齐 | 顶栏图标回到 `Search`；查询条与「清除」始终可见 |
| D6 | §3.10 详情四态含 unavailable | 详情只有 loading/error/两种文案；`unavailable` 归入 error 文案容器 | H5 详情本身只有 loading/error 两态（§3.10 同位状态） | 错误页保留 52px 头 + 重试 |
| D7 | §3.23 我的：真实 IAM 资料、订阅/节省双卡、11 个二级页、退出登录 | 资料行为本机态（名称「本机读者」、联系「未提供联系信息」、身份「本机模式」）；双卡映射为「收藏 N 篇/兴趣 N 个」；分组仅保留 内容与数据（收藏/兴趣）、偏好设置（设置）、关于；删除 阅读历史/离线内容/智能体用量/账号安全/登录设备/帮助与支持/退出登录 共 7 行 | 小程序无 IAM/订阅/用量/设备数据源；按任务要求“不虚构 H5 没有数据的条目，无数据就少一行” | 资料行/双卡/分组行/页脚几何与字号同基准；收藏数、兴趣数、设置入口、版本号均为真实本地数据 |
| D8 | §3.13 相关阅读取服务端 `relatedItems` | 用 `listFeed({pageSize:6})` 排除当前条目取前 3 条 | 核心服务端口无 related 接口；不新增原始 HTTP，也不改生成 SDK | 文案「继续阅读」、行几何、分类/标题/摘要/82×62 配图一致；失败行 `相关新闻暂不可用` |
| D9 | §4.3 反馈提交成功后「反馈已提交，将用于优化后续推荐」 | 端口新增可选的 `submitFeedback?`，demo 实现 resolve；页面据此显示成功/失败文案 | 端口原先没有反馈能力；为保留“有反馈”语义而扩展端口（不触碰鉴权/SDK） | 成功行 role=status，失败行 role=alert；两按钮 pending 时 `opacity:.45` |
| D10 | §4.4 评论动作失败由 H5 直接显示原始 error 文案 | 显示固定中文：`点赞失败，请重试`、`评论发布失败，请重试`、`删除失败，请重试`、`评论加载失败，请重试` | H5 原样打印异常信息（多为英文/技术文案），对本端用户不可读；§6.4 要求“有反馈”，但基准未给这些文案 | 统一 `.comments-error` role=alert；发布失败保留输入内容与回复目标 |
| D11 | §2.3 ≥700px 的 430px 桌面画框 | 不实现 | 小程序没有桌面浏览器场景 | 真机 100% 宽度与 H5 手机态一致 |
| D12 | §3.12 点赞计数 9px `max-width:30px` | 计数与图标并排（同一 36 按钮内 flex，gap 1） | H5 用 `grid;place-items:center` 把图标与计数叠在同一格，计数实际压在图标上（视觉缺陷） | 计数仍 9px、超长省略、`aria-pressed` 语义不变 |
| D13 | §3.2 日期 `Intl.DateTimeFormat("zh-CN")` | `formatMiniProgramToday()` → `M月D日周X`（如 `12月8日周一`） | 小程序 JSCore 的 `Intl` 不保证可用 | 输出与 H5 `zh-CN` 短格式一致 |
| D14 | §3.25 选择弹层为自绘全屏 Sheet（圆角 18 18 0 0、180ms 上滑） | 用原生 `picker` | L3⑥ 允许平台原生 Sheet；避免自绘第二套选择交互 | 行内值 + `›` 与 H5 选择行一致，选中即写值；不做 hover/预览色块（基准明确禁止照抄未挂载样式） |
| D15 | §0/§1 允许的深底白蒙层 | 仅用于 Hero/专题/评论占位（`#ffffffc4`、`#ffffff9e`、`#ffffff12`），其余颜色全部走令牌 | 符合 §0.1 | `tests/design-tokens.test.mjs` 对旧品牌色零容忍 |
| D16 | §4.2 H5 搜索结果会隐藏 featured/首条（Hero 计算未随 query 关闭） | 小程序搜索不丢条目 | H5 缺陷，§6.2.5 不复制 | 分区标题 N 条与结果数一致 |
| D17 | §3.1 选中项 `aria-current="page"` | 用 `aria-role`+`aria-label`，视觉保留三重信号 | WXML 不支持 `aria-current` 属性 | 颜色 + 实心图标 + 光点三重信号；`aria-label` 逐项可读 |
| D18 | §3.15「查看更多评论」加载中文案 | 加载中显示 `加载中…` 且 `opacity:.45`，同时禁用点击（`is-disabled`） | 对齐 §4.4 | 有更多时按钮可见，无更多时消失 |
| D19 | §3.0 触控 44px 级命中区 | 视觉尺寸按基准；主页头/详情参考 36–40，主题 tab 项整格可点（≈93×58） | 小程序不存在键盘与指针精度问题，44px 追加会破坏基准的紧凑布局 | 按钮均有 `aria-role`/`aria-label`，整卡/整行可点 |
| D20 | §6.4 reduced-motion | 未适配 | 小程序无 `prefers-reduced-motion` 查询 | 脉冲/旋转均为低幅度装饰，不影响状态可读性（风险 R4） |

## 4. §6.4 H5 自身缺口补齐情况

| H5 缺口 | 本端处理 | 位置 |
| --- | --- | --- |
| 首页无分页 | `onReachBottom` 加载更多，「正在加载更多」/「已经到底了」；失败 `更多新闻加载失败，请重试` | `pages/feed/index.ts|wxml` |
| 收藏失败静默 | 内联 `收藏失败，请重试` / `取消收藏失败，请重试`（role=alert），乐观态回滚 | `pages/feed`、`pages/search`、详情 |
| 频道/热榜失败静默 | 频道失败回落 6 个兜底频道；热榜失败 `实时热榜暂不可用` 并保留兜底列表 | `pages/feed/index.ts`（`resolveRanking`） |
| 提交搜索后表单不收起 | 提交后收起表单 | `pages/feed`、`pages/search` |
| 「推荐」缺 `aria-current` | 推荐/热榜/频道统一 `is-active` + 可读标签 | `pages/feed/index.wxml` |
| 助手按钮 `title` 代替 `aria-label` | 本端无助手页（D1）；其余可交互元素均加 `aria-role`/`aria-label` | 各页 |
| 无 reduced-motion | 见 D20 | — |
| 死 CSS（theme-preview/swatch/account-toggle/choice） | 未实现 | — |

## 5. 验证命令与结果

全部命令在仓库根目录实际执行（2026-12-08，Node v24.22.3 / pnpm 10.33.0，Windows）。

```bash
pnpm --dir apps/sdkwork-news-mini-program typecheck
```
```
> @sdkwork/news-mini-program@0.1.0 typecheck
> tsc --noEmit
（无输出，退出码 0）
```

```bash
pnpm --dir apps/sdkwork-news-mini-program test
```
```
> pnpm project:routes && pnpm test:routes && tsc --noEmit
routes: 7
root pages: 6
subpackage pages: 1
tabs: 4

✔ stylesheet carries every token declared in the authored table
✔ every authored token value is painted by the stylesheet
✔ light defaults match the H5 light column
✔ dark block matches the H5 dark column
✔ dark accent-solid stays identical to the light swatch (baseline §1.3)
✔ five accents are declared for both themes
✔ no page stylesheet keeps the previous brand palette
✔ route projection covers root and subpackage pages
✔ every tab declares a filled and outline icon pair
✔ every page root binds the theme and accent classes
✔ pages resolve the theme from the shared chrome helper
✔ the tab bar is custom and keeps the four existing tabs
✔ tab-root pages sync the tab bar selection
✔ no page markup hard-codes the legacy brand colour
✔ documented parity report exists
ℹ tests 15  ℹ pass 15  ℹ fail 0
```

```bash
pnpm --dir apps/sdkwork-news-mini-program build:mini-program
```
```
> pnpm project:routes && pnpm verify:config && tsc --noEmit
routes: 7
root pages: 6
subpackage pages: 1
tabs: 4
mini-program config and host boundaries verified
（退出码 0）
```

> `build:mini-program` 在改造前会因为 `src/pages/settings/index.ts` 直接调用 `wx.*` 而失败（`verify-config.mjs` 的主机边界规则）。本次把设置存储适配器收敛到 `src/bootstrap/chrome.ts`（`createNewsMiniProgramSettingsStorage`），并改用 `host.showToast`，该检查现已通过。

附加边界校验（非任务要求的三条命令，用于确认新增的 bootstrap/custom-tab-bar 没有破坏分层）：

```bash
node ../sdkwork-specs/tools/check-application-layering.mjs --root apps/sdkwork-news-mini-program
```
```
application layering check passed
```

## 6. 剩余风险

| # | 风险 | 影响 | 缓解 |
| --- | --- | --- | --- |
| R1 | 深色用户冷启动首帧可能闪一帧浅色（`page` 默认 light，`onShow` 才读存储） | 视觉抖动 | `app.json` 窗口底色 + 首屏 `setBackgroundColor` 已同步；如需彻底消除，需在 `app.ts` 的 `onLaunch` 前注入主题（Custom TabBar/页面首帧仍由调试基础库决定），本期未做 |
| R2 | `backdrop-filter` 在部分 Android WebView 不生效 | 玻璃头退化为不透明底 | 底色为 `--nw-surface-glass`（0.94–0.96 不透明度），退化后仍接近实色，不影响可读性 |
| R3 | 自定义 tabBar 与页面需要靠 `nw-tabbar-space` 预留高度 | 若后续新增 tab 根页面忘记占位，末条内容会被遮住 | 4 个 tab 页均已占位；`tests/theme-projection.test.mjs` 校验 tab 页集合，新增页需同步 |
| R4 | 未适配 reduced-motion（D20） | 脉冲/旋转常驻 | 幅度小、无闪烁；如需可给 `wx.getSystemSetting` 增加分支（当前无该能力） |
| R5 | 胶囊避让只作用于首页顶栏与详情头（`readCapsuleRightInset`）；其它页右侧无动作 | 若将来在其它页右上加按钮，需复用同一 inset | 已在 `chrome.ts` 提供通用函数 |
| R6 | 设计令牌存在“TS 表 + wxss”两份载体，靠测试保证不漂移 | 若测试被跳过，可能手改 wxss 造成偏差 | `test`/`build` 均会运行该测试；令牌改动必须两边同步 |
| R7 | 详情页「点赞计数」与图标并排（D12）、评论动作文案为新增中文（D10） | 与 H5 逐字不同 | 已在偏差清单登记；不影响信息层级与状态可读性 |
| R8 | 小程序真机字体度量与 H5 有差异（PingFang/系统字体） | 行高可能 ±1–2px | §6.1 L2 允许 ±2px 并按平台字体度量微调；字号/字重按基准值 |
| R9 | 布局大量使用 flex 的 `gap`（基准同款） | iOS < 14.5 的旧 WebView 不识别 `gap`，间距会塌陷 | 微信当前最低支持版本已覆盖；如需兜底可改用 margin 方案（未做，避免与基准的间距值分叉） |

## 7. 改动文件清单

**设计令牌 / 共享投影**

- `packages/sdkwork-news-mp-commons/src/theme.ts`（重写：`--nw-*` 全量令牌、accent 5 套、主题解析、画布色）
- `packages/sdkwork-news-mp-commons/src/format.ts`（新增分区标题/条数/查询条/阅读时长文案）
- `packages/sdkwork-news-mp-commons/src/status.ts`（新增四态词汇与失败映射）
- `packages/sdkwork-news-mp-commons/src/index.ts`
- `packages/sdkwork-news-mp-core/src/contracts.ts`（新增可选 `submitFeedback` 端口与反馈类型）
- `packages/sdkwork-news-mp-news/src/view-models.ts`（卡片投影、热榜行、`readMinutes`）
- `packages/sdkwork-news-mp-news/src/favorites.ts`（新增：收藏端口，无平台 API）
- `packages/sdkwork-news-mp-news/src/services/demo-news-service.ts`
- `packages/sdkwork-news-mp-news/src/index.ts`

**应用外壳 / 主题 / tabBar**

- `src/app.json`（`tabBar.custom` + 令牌色 + 窗口底色）
- `src/app.wxss`（令牌变量 + 全局 UI kit）
- `src/bootstrap/chrome.ts`（新增：主题解析、系统跟随、窗口底色、胶囊避让、设置存储适配器、页面锚点滚动）
- `src/custom-tab-bar/index.{json,ts,wxml,wxss}`（新增）
- `types/miniprogram.d.ts`（主题/窗口/胶囊/滚动/组件类型）

**页面**

- `src/pages/feed/index.{ts,wxml,wxss}`（重写）
- `src/subpackages/news/pages/article/index.{ts,wxml,wxss}`（重写）
- `src/pages/search/index.{ts,wxml,wxss}`（重写）
- `src/pages/ranking/index.{ts,wxml,wxss}`（重写视觉）
- `src/pages/topics/index.{ts,wxml,wxss}`（重写视觉）
- `src/pages/profile/index.{ts,wxml,wxss}`（重写）
- `src/pages/settings/index.{ts,wxml,wxss,json}`（重写视觉 + 主题回灌 + 主机边界修复）

**测试**

- `tests/design-tokens.test.mjs`（新增）
- `tests/theme-projection.test.mjs`（新增）
- `tests/route-projection.test.mjs`（未修改，继续通过）

**未修改**：H5、PC、Flutter 任何源码；`generated` SDK；`docs/quality/parity/H5_UI_BASELINE.md`；路由集合与 route id。

**文档**：`apps/sdkwork-news-mini-program/README.md`（补充令牌/主题/tabBar 结构与基准入口）。

## 8. 第二轮回归修复（审计闭环）

本节记录 `MINI_PROGRAM_AUDIT.md`（对齐度 85%，P0×2 / P1×7 / P2×22）中 P0、P1 与关键 P2 的处置结果。

| 缺陷 | 处置 | 位置 |
| --- | --- | --- |
| P0-1 系统深色整链失效 | `app.json` 增加 `darkmode: true` 与 `themeLocation: "theme.json"`；`theme.json` 声明 light/dark 的窗口底色与导航文字（light `#f3f6fc` / dark `#151517`），系统主题变化才可触发 `wx.onThemeChange`，`appearance=system` 现在可解析为 dark | `src/app.json`、`src/theme.json`（新增） |
| P0-2 详情错误态重试死链 | 页面记录 `articleId`，`retry()` 只依赖 `articleId`；失败态点「重试」可重新加载 | `src/subpackages/news/pages/article/index.ts` |
| P1-1 tab 图标不随 accent | 重绘 tab 图标：未选中 light `#8b99ac` / dark `#7c7f88`；选中按 5 套 accent × 2 主题各一套（light blue `#1d4ed8` … amber `#b45309`；dark blue `#7fb1ff` … amber `#f3b34d`），共 48 个 PNG；`resolveNewsMiniProgramTabIcons()` 按 `{theme, accent}` 计算，自定义 tabBar 通过 `observers` 在主题/accents 变化时重建图标对 | `packages/sdkwork-news-mp-shell/src/navigation/tabs.ts`、`src/custom-tab-bar/*`、`src/assets/tabbar/*` |
| P1-2 详情底部预留叠加 | 删除详情页多余的 `.nw-safe-bottom`，只保留 `padding-bottom: calc(70px + safe)` 与固定 54px 操作条 | `src/subpackages/news/pages/article/index.wxml` |
| P1-3 设置动作行只有占位 toast | 设置页对 `account` 分组与 `account-security` / `news-membership` / `voice` 分区做投影过滤：小程序没有对应工作流时不渲染该行，而不是给出可点无反应的假入口 | `src/pages/settings/index.ts` |
| P2-22 `aria-current` 布尔取值 | 改为 `'page' : ''` 字符串 | `src/custom-tab-bar/index.wxml` |
| P2-21 图标测试只校验声明 | 新增测试校验 4 个图标在 5 套 accent × 2 主题下的 48 个文件存在，并校验 `darkmode` / `theme.json` 声明 | `tests/route-projection.test.mjs` |

回归结果（仓库根，2026-12-08）：`pnpm --dir apps/sdkwork-news-mini-program typecheck` 退出 0；`test` 17 通过 / 0 失败（原 16 + 新增图标/主题断言）；`build:mini-program` 通过（routes 7 / root pages 6 / subpackage 1 / tabs 4 / host boundaries verified）。

仍未闭环（保留在审计报告，属平台或能力限制）：P1-4 `hover-class` 按压反馈（`:active` 在真机有效性待验证）、P2 级图标尺寸 −2～−8px、频道条 stickyTop 少算 1px 边框、无 reduced-motion 查询；这些不影响状态可读性与信息层级。


## 9. 2026-12-28 ?????

????????????????`hover-class="is-pressed"`????????? picker ??????????? aria/???????????????????/????????????????? `tests/regression-guards.test.mjs`?22 ???????????? [REGRESSION_2026-12-28.md](REGRESSION_2026-12-28.md)?

## 10. 2026-12-28 第七轮回归补充

- 设置中心动作行不再全部隐藏：新增真实本地工作流的 action 行渲染与 `onAction` 处理器，支持「清除缓存」与「恢复默认设置」。
- 「清除缓存」仅通过 `bootstrap/chrome.ts` 清理 `sdkwork.news.cache.*` 缓存命名空间并提示「缓存已清空」，不触碰偏好、收藏与账号数据；「恢复默认设置」调用共享 `runtime.reset()` 并提示成功/失败。
- 其余缺少小程序工作流的动作（登录设备/订阅用量/语音/离线下载/法律条款等）继续保持投影隐藏，避免可点无响应；action 行具备整行命中、`hover-class="is-pressed"` 按压态与 `aria-role="button"` 语义。
- 回归验证：小程序 `pnpm test` 22 tests passed，`pnpm build:mini-program` 通过（routes 7 / root pages 6 / subpackage 1 / tabs 4 / host boundaries verified）。
- 第九轮继续补齐：全部可点击节点补充 `aria-role` 与 `aria-label`，新增守卫测试锁定，回归测试增至 23 项并通过。
