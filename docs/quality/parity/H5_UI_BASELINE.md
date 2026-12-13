# H5 客户端 UI 与交互对齐基准

状态：可执行基线（H5 源码为唯一事实来源）｜适用端：微信小程序 `apps/sdkwork-news-mini-program`、Flutter `apps/sdkwork-news-flutter-mobile`｜基准代码 `apps/sdkwork-news-h5`

本文只固化 H5 现网的视觉与交互契约，不设计新东西。数值全部取自 CSS 变量、内联值或 TSX 常量并标注出处；本文标"未挂载"的样式是死代码，**不要对齐**。

## 0. 出处缩写与硬约束

| 缩写 | 文件 |
| --- | --- |
| `theme.css` / `app.css` / `theme.ts` / `App.tsx` / `main.tsx` / `index.html` | `apps/sdkwork-news-h5/src/` 下同名文件 |
| `shell.tsx`/`shell.css` | `packages/sdkwork-news-h5-shell/src/index.tsx` / `styles.css` |
| `news.tsx`/`news.css` | `packages/sdkwork-news-h5-news/src/index.tsx` / `styles.css` |
| `comments.tsx`/`comments.css` | `packages/sdkwork-news-h5-comments/src/…` |
| `assistant.tsx`/`assistant.css`/`interaction.css`/`schedule.tsx` | `packages/sdkwork-news-h5-assistant/src/…` |
| `store.tsx`/`store.css` | `packages/sdkwork-news-h5-ai-store/src/…` |
| `account.tsx`/`account.css`/`overview.tsx`/`detail.tsx` | `packages/sdkwork-news-h5-account/src/…` |
| `settings.tsx`/`settings.css` | `packages/sdkwork-news-h5-settings/src/…` |

`assistant.css`、`interaction.css`、`settings.css` 是压成单行的 CSS，按选择器 + 声明值引用。

1. 颜色不许硬编码，业务色一律来自 `--nw-*`；只允许深底白蒙层（`#ffffffc4`、`#ffffff9e`、`#ffffff21`、`#ffffff12`）。
2. 主题只有一个开关：`<html data-news-theme="light|dark" data-news-accent="blue|cyan|violet|emerald|amber">`（`theme.ts:29-39`）。
3. 安全区不能统一成一个变量，逐处对照 §2.4。

## 1. 设计令牌

### 1.1 承载与切换

`data-news-theme` / `data-news-accent` 写在根元素；`root.style.colorScheme` 同步；`meta[theme-color]` 写 `#f3f6fc`（light）/ `#151517`（dark）（`theme.ts:33-38`、`index.html:6`）。`index.html:8-30` 内联脚本先解析 localStorage 再设属性以避免闪白；`main.tsx:9` 在 React 渲染前再 `applyH5Theme` 一次。存储键 `localStorage["sdkwork.news.ui.theme"]`，值 `{accent, appearance}`。

### 1.2 令牌全量（`theme.css:11-124`）

| 令牌 | light | dark |
| --- | --- | --- |
| `--nw-accent` | `#1d4ed8` | `#7fb1ff` |
| `--nw-accent-bright` | `#2563eb` | `#a9c8ff` |
| `--nw-accent-solid` | `#2563eb` | `#2f6bff` |
| `--nw-accent-solid-hover` | `#1d4ed8` | `#4f8dff` |
| `--nw-accent-on-deep` | `#8db8ff` | `#9cc2ff` |
| `--nw-accent-soft` | `#e8f0ff` | `rgba(79,141,255,0.16)` |
| `--nw-accent-line` | `#c3d7ff` | `rgba(79,141,255,0.34)` |
| `--nw-accent-deep` | `#0d2a5c` | `#0d2350` |
| `--nw-accent-glow` | `rgba(37,99,235,0.3)` | `rgba(79,141,255,0.32)` |
| `--nw-accent-glow-soft` | `rgba(37,99,235,0.12)` | `rgba(79,141,255,0.14)` |
| `--nw-on-accent` | `#ffffff` | 未覆盖（继承白） |
| `--nw-bg` | `#f3f6fc` | `#151517` |
| `--nw-surface` | `#ffffff` | `#1c1c1f` |
| `--nw-surface-soft` | `#f8fafd` | `#202024` |
| `--nw-surface-sunken` | `#eef3fa` | `#111113` |
| `--nw-surface-hover` | `#eff4fb` | `#26262b` |
| `--nw-surface-active` | `#e6eef9` | `#2d2d33` |
| `--nw-surface-glass` | `rgba(255,255,255,0.96)` | `rgba(21,21,23,0.94)` |
| `--nw-line-soft` | `#eef2f8` | `#242428` |
| `--nw-line` | `#e1e8f2` | `#2f2f35` |
| `--nw-line-strong` | `#cbd7e7` | `#3f3f47` |
| `--nw-ink` | `#0e1a2c` | `#f3f3f5` |
| `--nw-ink-2` | `#35445c` | `#c9c9d0` |
| `--nw-muted` | `#65758c` | `#9a9aa3` |
| `--nw-faint` | `#8b99ac` | `#7c7f88` |
| `--nw-subtle` | `#a7b4c4` | `#61646d` |
| `--nw-deep` | `#07182f` | `#0e0e10` |
| `--nw-deep-2` | `#0d2444` | `#151517` |
| `--nw-deep-3` | `#16345c` | `#1c1c1f` |
| `--nw-on-deep` | `#ffffff` | `#f5f5f7` |
| `--nw-on-deep-2` | `#d3e0f2` | `#d2d2d8` |
| `--nw-on-deep-3` | `#93a9c6` | `#9c9ca6` |
| `--nw-success` / `-soft` | `#0f9f6e` / `#e3f8ef` | `#34d399` / `rgba(52,211,153,0.14)` |
| `--nw-warning` / `-soft` | `#b7791f` / `#fdf3e1` | `#f0b34f` / `rgba(240,179,79,0.14)` |
| `--nw-danger` / `-strong` | `#d14343` / `#b42318` | `#ff7b7b` / `#ff9b9b` |
| `--nw-danger-soft` / `-line` | `#fdecec` / `#f3c2c0` | `rgba(255,123,123,0.13)` / `rgba(255,123,123,0.34)` |
| `--nw-overlay` | `rgba(4,13,29,0.58)` | `rgba(6,6,8,0.74)` |
| `--nw-hero-overlay` | `rgba(4,12,26,0.92)` | `rgba(6,6,7,0.94)` |
| `--nw-shadow-color` | `rgba(15,39,80,0.1)` | `rgba(0,0,0,0.46)` |
| `--nw-shadow-color-soft` | `rgba(15,39,80,0.06)` | `rgba(0,0,0,0.3)` |
| `--nw-shadow-color-strong` | `rgba(5,18,40,0.32)` | `rgba(0,0,0,0.66)` |

H5 样式中**实际未被引用**的令牌：`accent-solid-hover`、`on-accent`、`accent-on-deep`、`success-soft`、`shadow-color-soft`、`danger-line`。不要据此发明 hover 态或新组件。`--nw-success` 只用于会话头部在线点。

### 1.3 五套 accent（`theme.css:128-230`）

| 调色 | accent（light/dark） | accent-solid（light/dark） | accent-soft（light/dark） | accent-line（light/dark） | accent-deep（light/dark） |
| --- | --- | --- | --- | --- | --- |
| blue | `#1d4ed8` / `#7fb1ff` | `#2563eb` / `#2f6bff` | `#e8f0ff` / `rgba(79,141,255,.16)` | `#c3d7ff` / `rgba(79,141,255,.34)` | `#0d2a5c` / `#0d2350` |
| cyan | `#0e7490` / `#4fd6e8` | `#0891b2` / `#0891b2` | `#e0f7fb` / `rgba(8,145,178,.18)` | `#b5e8f2` / `rgba(34,211,238,.35)` | `#083a47` / `#062f3b` |
| violet | `#6d28d9` / `#b79aff` | `#7c3aed` / `#7c3aed` | `#f1eaff` / `rgba(124,58,237,.18)` | `#ded0ff` / `rgba(167,139,250,.35)` | `#2a1358` / `#24104d` |
| emerald | `#0b7a55` / `#4ad6a6` | `#0f9f6e` / `#0f9f6e` | `#e3f8f0` / `rgba(15,159,110,.16)` | `#b8ebd9` / `rgba(52,211,153,.32)` | `#083b2a` / `#072f22` |
| amber | `#b45309` / `#f3b34d` | `#d97706` / `#d97706` | `#fdf1dc` / `rgba(217,119,6,.16)` | `#f2d6a2` / `rgba(251,191,36,.32)` | `#4a2a05` / `#3d2305` |

| 调色 | accent-bright（light/dark） | on-deep（light/dark） | glow（light/dark） |
| --- | --- | --- | --- |
| blue | `#2563eb` / `#a9c8ff` | `#8db8ff` / `#9cc2ff` | `rgba(37,99,235,.3)` / `rgba(79,141,255,.32)` |
| cyan | `#0891b2` / `#8ae8f5` | `#63dbee` / `#7fe6f4` | `rgba(8,145,178,.3)` / `rgba(34,211,238,.32)` |
| violet | `#7c3aed` / `#d3c4ff` | `#b79aff` / `#c9b2ff` | `rgba(124,58,237,.3)` / `rgba(167,139,250,.32)` |
| emerald | `#0f9f6e` / `#86efc4` | `#6fe0b5` / `#7ce9c0` | `rgba(15,159,110,.28)` / `rgba(52,211,153,.3)` |
| amber | `#d97706` / `#fbd38d` | `#f7c166` / `#f8c97a` | `rgba(217,119,6,.28)` / `rgba(251,191,36,.3)` |

关键事实：**dark 的 `accent-solid` 与 light 同色**（cyan/emerald/amber 完全未改），只有 `accent` 与 `accent-bright` 变亮，所以深色实心按钮仍是浅色品牌实色 + 白字。glow-soft 为同色 alpha `.12`（emerald/amber `.11`；dark `.14`，emerald/amber `.13`）。

### 1.4 默认值与解析

| 项 | 规则 |
| --- | --- |
| 默认 accent | `blue`（`readAccent` 兜底） |
| 默认 appearance | `system`（`DEFAULT_NEWS_ACCOUNT_THEME`） |
| `system` 解析 | `matchMedia("(prefers-color-scheme: dark)")` 命中 → `dark`，否则 `light`（`resolveNewsAccountTheme`） |
| system 监听 | 仅 `appearance==="system"` 时注册 `change` 监听，卸载时移除（`App.tsx:54-63`） |
| 首帧兜底 | 无存储时按系统；脚本异常时强制 `light`（`index.html:14-30`） |
| 预览覆盖 | `?theme=dark|light|system&accent=<5 值>`，非法值回落存储（`theme.ts:15-26`） |

## 2. 字体与排版

### 2.1 全局

字体栈 `Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`；`font-synthesis: none`；`text-rendering: optimizeLegibility`；`* { box-sizing: border-box }`；按钮/输入强制 `font: inherit; letter-spacing: 0`；焦点环 `outline: 2px solid var(--nw-accent); outline-offset: 2px`（`app.css:1-43`）。选中文本 light = 底 `accent-soft`/字 `accent`，dark = 底 `accent-line`/字 `on-deep`（`theme.css:240-248`）。Georgia 衬线只用于 3 处数字/字形：热榜序号 `700 14px/1`、`Aa` `700 15px/1`、字号按钮 `600 11px/1`。

### 2.2 字号层级（全站实际值）

| 角色 | 字号/字重/行高/字距 | 出处 |
| --- | --- | --- |
| 详情 H1 | 25/800/1.38/-0.6px | `.news-h5-detail h1` |
| Hero H1 | 21/800/1.36/-0.4px（≥700px 26px、宽 82%） | `.news-h5-hero h1` |
| 页面 H1 | 助手 23 / 精选 22 / 我的 22 | 各 `> header h1` |
| 分区 H2 | 17/800/-0.3px | `.news-h5-section-heading h2` |
| 评论 H2 | 16/800 | `.news-h5-comments__header strong` |
| 卡片 H3 | 15/700/1.46/-0.2px（≥700px 16px） | `.news-h5-card h3` |
| 正文 | 16/400/1.92 两端对齐；大字号 18/2（≥700px 17px） | `.news-h5-detail__body p` |
| AI 摘要正文 | 13/600/1.72 | `.news-h5-ai-summary p` |
| 评论正文 | 13/400/1.7 | `.news-h5-comment__body > p` |
| 卡片摘要 | 11/400/1.55（2 行截断） | `.news-h5-card p` |
| 列表标题 | 13～14（热榜 13/650/1.45） | `news.css`、`store.css` |
| 说明 | 10～12 | 各组件 |
| Meta | 常规 9～10，最小 8 | `news.css`、`store.css`、`account.css` |
| Tab 标签 | 10 / 行高 15 | `shell.css` |

字重集合：400、600、650、700、750、800、850、900。**不要引入 500。**

### 2.3 页面容器

| 断点 | 规则（`app.css:13-25`、`120-135`） |
| --- | --- |
| < 700px | `#root` 100%×100%，`body{overflow:hidden}`，全屏 |
| ≥ 700px | `#root` 宽 **430px**、高 `min(900px, 100vh - 24px)`、`margin: 12px auto`、圆角 **12px**、`box-shadow: 0 18px 52px var(--nw-shadow-color-strong)`、`overflow: hidden` |
| ≥ 700px 画布 | `body` 叠 `radial-gradient(900px 520px at 50% -10%, accent-glow-soft, transparent 60%)` + `surface-sunken` |
| 滚动 | `body` 不滚；每页自己 `overflow-y:auto` + `overscroll-behavior-y:contain` + 隐藏滚动条 |
| 启动屏 | `radial-gradient(circle at 50% 30%, accent-glow-soft, transparent 48%)` + `bg` |

430px 是桌面浏览器的"手机画框"，真机永远 100%。

### 2.4 安全区矩阵（逐处）

| 容器 | 用法 |
| --- | --- |
| 底部 Tab 栏 | `height: calc(58px + env(safe-area-inset-bottom))`；`padding: 3px 8px env(...)` |
| 详情操作条 | 固定定位，`min-height: 54px`，`padding-bottom: env(...)`；详情页预留 `padding-bottom: calc(70px + env(...))` |
| 助手列表头 | `height: 76px`；`padding: calc(10px + env(safe-top)) 17px 8px` |
| 会话头 | `height: calc(58px + env(safe-top))`；`padding: env(safe-top) 10px 0` |
| 会话输入栏 | `min-height: 58px`；`padding: 7px 8px calc(7px + env(safe-bottom))` |
| Sheet | `padding: 0 16px calc(16px + env(safe-bottom))`；日程 footer `12px 16px calc(12px + …)` |
| 精选头 / 详情头 | `calc(70px + safe-top)` / `calc(58px + safe-top)`，`padding: env(safe-top) … 0` |
| 我的头 / 二级页头 | `calc(64px + safe-top)` / `calc(58px + safe-top)` |
| 主内容底留白 | 精选/我的 `calc(28px + safe-bottom)`；我的二级页 `calc(30px + …)` |
| 设置中心 | 头 `calc(env(safe-top,0px) + 8px) 12px 8px`；保存条 `10px 12px calc(env(safe-bottom,0px) + 10px)` |

`index.html:5` 已声明 `viewport-fit=cover`，这是 `env()` 生效前提；小程序兼容 iOS 11 需双写 `constant()`。

## 3. 组件基线

### 3.0 通用规格（先统一，避免逐页重复）

**圆角只用 9 档**：3（kicker/角标/气泡尖角）、4（小按钮/标签/图标钮）、5（输入框/select/开关行按钮）、6（缩略图/中号按钮/输入框）、7（面板/Sheet 输入/44–58px 图标块）、8（品牌 mark/AI 摘要/Sheet 顶角）、9（评论输入卡）、10（Hero/列表容器）、12（桌面画框/设置分组）、14–18（胶囊：高 28→14、34→17、36→18、搜索框 18）。

**描边**：常规 `1px solid var(--nw-line)`；强调 `--nw-line-strong`；虚线 `1px dashed var(--nw-line-strong)`；设置中心内分隔用 `--nw-line-soft`。

**阴影只有 5 个**：品牌 mark `0 5px 12px accent-glow`；聚焦/选中环 `0 0 0 3px accent-glow-soft`；tab 光点 `0 0 8px accent-glow`；Sheet `0 -10px 32px accent-glow-soft`；Skill 弹层 `0 -16px 44px accent-glow`；桌面画框用 `0 18px 52px shadow-color-strong`。

**动效**：`color .15s ease`（tab）、`transform .4s ease`（Hero 图）、`background/transform .18s`（日程开关）、`.16s ease`（账户开关）、`150ms ease`（设置开关）、`180ms ease-out` 自 `translateY(12%)` 滑入（设置选择弹层）、`1.8s` 更新点脉冲、`.8–.9s linear` 加载环、`.8s steps(1)` 流式光标。全站无 `prefers-reduced-motion`（仅设置中心有）。

**触控**：视觉尺寸常见 26–36px；助手页对头部按钮、搜索框、统计卡按钮、分区头按钮追加 44px 最小命中区。其余不小于 28px。

**禁用态三种并存**：`opacity:.45`（评论、助手、Sheet 通用）、`.55`（Sheet footer）、`.35`（删除时段）。按组件取用，不要统一。

**无障碍**：失败用 `role="alert"`，加载/空用 `role="status"` 或 `aria-live="polite"`；列表项键盘可达（`role="button"` + `tabIndex=0` + Enter/Space）。

### 3.1 底部 Tab 栏（`shell.tsx:7-56`、`shell.css`）

| 项 | 值 |
| --- | --- |
| 结构 | `.news-h5-shell` > `main` + `nav[aria-label="主导航"]` > 4×`button`（`span.news-h5-shell__icon > svg` + `span`） |
| 4 项（顺序固定） | 首页 `House` / 助手 `Bot` / 精选 `Compass` / 我的 `UserRound`；默认 home（`App.tsx:47`） |
| 布局 | `grid; repeat(4, minmax(0,1fr))`；`z-index: 20` |
| 尺寸 | `height: calc(58px + safe-bottom)`；`padding: 3px 8px env(safe-bottom)` |
| 背景 | `--nw-surface-glass` + `backdrop-filter: blur(16px)`；上边 `1px solid --nw-line` |
| 按钮 | `flex column; gap: 2px; font-size: 10px; transition: color .15s ease`；未选中 `--nw-faint`，选中 `--nw-accent` |
| 图标 | `size=20`；盒 26×24 居中；**选中 `fill="currentColor"` + `strokeWidth 2.2`，未选中 `fill="none"` + `strokeWidth 1.9`** |
| 选中光点 | `::after` 5×5 圆，`top:-4px; right:-5px`，`--nw-accent-bright`，`0 0 8px accent-glow` |
| 文本 | 行高 15px |
| 交互 | 点击切换；选中项 `aria-current="page"`；`showTabBar=false` 时整条不渲染 |

选中态是三重信号：颜色 + 填充 + 光点。

### 3.2 App 顶栏（首页）

`header.news-h5-appbar`（sticky `top:0; z-index:12`，`min-height: 58px`，`padding: 7px 14px`，≥700px 左右 18px，底 `--nw-surface`，下边 1px）> `div.news-h5-brand`（`span.news-h5-brand__mark` 32×32 圆角 8 底 `accent-solid` 白字 17/800「头」+ `div > strong + small`）+ `div.news-h5-appbar__actions > button.news-h5-icon-button`。
品牌名 17/800/1.15/-0.3px「SDKWork 头条」；副行 10px `--nw-muted`，内容 `Intl.DateTimeFormat("zh-CN",{month:"long",day:"numeric",weekday:"short"})`（如「12月8日周一」）。图标按钮 36×36 圆形、色 `--nw-ink`、`:active` 底 `--nw-surface-sunken`；图标未展开 `Search 20`、展开 `X 20`；`aria-label`「搜索新闻」/「关闭搜索」+ `aria-expanded`。顶栏**只有搜索一个动作**。

### 3.3 搜索表单（首页）

`form.news-h5-search[role=search]`：`padding: 9px 12px; gap: 8px`，底 `--nw-surface`，下边 1px；`Search 17`（`aria-hidden`，`--nw-muted`）+ 输入框（高 36、`padding: 0 12px`、圆角 18、边 1px `--nw-line`、底 `--nw-bg`、13px；聚焦换边 `--nw-accent` + 底 `--nw-surface` + `0 0 0 3px accent-glow-soft`）+ 提交按钮（高 34、`padding: 0 14px`、圆角 17、`accent-solid`、白 12/700，「搜索」）。占位「搜索新闻、话题或来源」，`aria-label="搜索新闻"`，`autoFocus`。该行**不吸顶**；频道条固定 `top: 58px` 只对齐顶栏。
精选页搜索是另一套：`form` 高 48、`padding: 6px 14px`；输入框透明无边框、12px；按钮高 32、圆角 4（`store.css:47-77`）。

### 3.4 频道条

`nav.news-h5-channels[aria-label="新闻分类"]`（sticky `top:58px; z-index:10`，`flex; gap: 18px; overflow-x:auto; padding: 0 14px`，底 `--nw-surface`，下边 1px，隐藏滚动条）> 推荐 + 热榜 + N 频道。
项：高 44，14px，`--nw-ink-2`，`nowrap`，`flex: 0 0 auto`；选中 15px/800 `--nw-ink`，`::after` 指示条 `left/right:3px; bottom:3px; height:3px; radius 2; background: --nw-accent-solid`。频道来自 `listChannels()`，失败/为空用 6 个兜底：要闻/科技/财经/商业/国际/政策。热榜与频道按钮选中时带 `aria-current="page"`，**「推荐」只加 `is-active` 不带 aria-current**（H5 已知不一致）。

### 3.5 Hero 大图卡

`section.news-h5-hero`（`margin: 12px 12px 0; radius 10; aspect-ratio: 1.55`（≥700px 1.85）；底 `--nw-deep`；`overflow: hidden`；`:focus-visible` 2px accent 环）> `img`（`cover; opacity:.72; transition transform .4s`，`:active` `scale(1.02)`）或 `span.news-h5-hero__glyph` + `div.news-h5-hero__content`。
无图态 `.is-text`：`radial-gradient(circle at 86% 12%, accent-deep 0, transparent 44%)` + `linear-gradient(135deg, deep-2, deep)`，叠 160px/900 `#ffffff12` 首字（`right:-6; bottom:-26`）。内容层 `inset:0; padding:18px; justify-content:flex-end`，蒙层 `linear-gradient(180deg, overlay 25%, hero-overlay 100%)`。
kicker：`Flame 12` +「今日要闻」，`padding: 3px 7px`，圆角 3，`accent-solid`，白 10/700。标题 21/800/-0.4px/1.36 白字；摘要 12/1.55 `#ffffffc4` 2 行截断，`margin-top 7`；脚注 10px `#ffffff9e`，`gap 8`，`margin-top 10`（来源 + 时间）。整卡 `role="button" tabIndex=0`，`aria-label="阅读 {title}"`，Enter/Space 打开。出现条件：`status==="ready"` && 有 hero && 非搜索态；hero = 显式 lead 或（列表>1 时）`featured` 首项或第一条。

### 3.6 话题 chips 与 3.7 分区标题

`section.news-h5-topics[aria-label="热门话题"]`：`padding: 12px 12px 2px; gap: 7px`，横向滚动；chip 高 28、`padding: 0 10px`、边 1px `--nw-line`、圆角 14、底 `--nw-surface`、11px `--nw-ink`，`Hash 12` 前置；按下态 → 边 `--nw-line-strong`、底 `accent-soft`、字 `accent`。5 个固定词：AI Agent、低空经济、美联储、供应链、新能源。
`div.news-h5-section-heading`：`padding: 16px 14px 8px`，两端对齐；H2 17/800/-0.3px（值：搜索 `“{query}”的结果`／频道 `{频道}频道`／默认 `最新动态`）；右侧 `span` 10px `--nw-accent`「实时更新」+ 5×5 圆点（`accent-solid` + `0 0 0 3px accent-glow-soft` + 1.8s 脉冲）；最右 `small` 10px `--nw-faint`「{n} 条」（0 条不显示）。

### 3.8 资讯卡片 + 收藏按钮

列表 `.news-h5-feed`（`margin: 0 12px; radius 10; 底 --nw-surface; overflow hidden`）> `article.news-h5-card`（`flex; gap:12px; padding:14px`；下边 1px；`:last-child` 去边；`:active` 底 `--nw-surface-soft`；`:focus-visible` 2px 环 `offset:-2px`）> `div.news-h5-card__content` + 缩略图。
meta 行 10px `--nw-faint`，`gap 7`，首项分类 `--nw-accent`/700，`featured` 追加 `Flame 11`+「精选」；标题 15/700/-0.2px/1.46，3 行截断；摘要 11/1.55 两行截断 `--nw-muted`；`reason` 行 `margin-top 6; padding-left 8; border-left 2px accent-line`，10/1.5 `--nw-accent`；脚注 `margin-top:auto; padding-top:8; gap:8`，信息区 9px `--nw-faint`（来源／时间／`Clock3 11`+「{n} 分钟」）。
缩略图 104×78、圆角 6、`cover`、底 `--nw-surface-sunken`；无图时为首字水印 30/900、`opacity .86`，底按分类：商业→warning 渐变，其余（国际/政策/科技/财经/默认）全部 `linear-gradient(135deg, accent-solid, accent-deep)`。首条大图变体 `.has-large-image`：转纵向、图 `order:-1`、宽 100%、高 170。
收藏按钮：28×26、圆角 4、透明底、`Bookmark 16`；未收藏 `fill=none` 色 `--nw-muted`，已收藏 `fill=currentColor` + `.is-saved` 色 `--nw-accent`；pending 换 `LoaderCircle 16.is-spinning` 且 `disabled`；`aria-label`「收藏/取消收藏 {title}」+ `aria-pressed`；点击必须 `stopPropagation()`。整卡 `role="button"` + `aria-label="阅读 {title}"`。

### 3.9 热榜

`section.news-h5-ranking[aria-label="今日热榜"]`（`margin: 12px; radius 10; 底 --nw-surface`）> `header`（`padding:14; gap:9`，下边 1px；H1 19/800「今日热榜」+ 10px `--nw-muted`「全网热度聚合 · 每 5 分钟更新」+ `TrendingUp 19` `--nw-accent`）+ `ol`。
行 `padding: 13px 14px; gap: 10px`，下边 1px；序号宽 20、`700 14px/1 Georgia`、居中、`--nw-faint`，前 3 名 `.is-hot` → `--nw-accent`；标题 13/650/1.45；来源 9px `--nw-faint`；尾 `Flame 14` `accent`。空态 `li.is-empty`：居中、`padding: 50px 14px`、12px，「热榜正在聚合，请稍后刷新。」热榜是首页的**内联态**，不是独立页面；数据优先 `trendingItems`，空则用当前 `items`。

### 3.10 状态页 / 3.11 搜索结果条

首页 `.news-h5-state`：`min-height: 310px; padding: 40px 24px`，纵向居中，`--nw-muted`，文本居中；`h2` 15px `--nw-ink`（`margin: 12px 0 4px`）；`p` 11/1.6；按钮 `margin-top:12; padding: 8px 14px; border 1px --nw-line; radius 18; 11px`，`RefreshCw 14`+「重试」。

| 变体 | 图标 | 标题 | 说明 | role |
| --- | --- | --- | --- | --- |
| loading | `LoaderCircle 22` 旋转 | 正在加载今日资讯 | 正在连接你的个性化频道。 | `aria-live=polite` |
| unavailable | `WifiOff 23` | 新闻服务未连接 | 完成登录并连接新闻服务后即可查看内容。 | status |
| error | `WifiOff 23` | 新闻流暂不可用 | —（带重试） | alert |
| empty | `Search 23` | 暂无匹配新闻 | 可以切换分类或调整搜索关键词。 | status |

同位状态（形态一致、尺寸各自不同）：详情 `正在加载新闻详情`/`新闻详情加载失败`+重试；评论（`min-height:150; padding:26px 12px`）`正在加载评论`/`评论服务未连接`/`评论加载失败`+重试/`还没有评论`；助手列表（`min-height:118`）`正在同步助手`/`助手列表暂不可用`+重试/`尚未创建阅读助手`/`未找到匹配的助手`；助手会话（`min-height:180`）`正在同步消息`/`消息暂不可用`+重试/`暂无消息`；精选（`min-height:310; padding:42px 22px`）`正在加载目录`/`AI Store 服务未连接`/`AI Store 暂不可用`+重试/`暂无匹配条目`；我的（`min-height:410`）`正在读取账号`/`账号服务未连接`/`账号信息暂不可用`+重试；我的二级页（`min-height:340`）按页定制；启动失败全屏「服务暂不可用」+「连接配置未就绪，请稍后重试或联系管理员。」。

搜索结果条 `div.news-h5-query`：`padding: 11px 14px`，底 `--nw-surface`，下边 1px，12px；左 `“{query}”的搜索结果`，右「清除」12px `--nw-accent` 无边框；仅"有 query 且非热榜"时出现在 `main` 顶部。

### 3.12 详情页头

`header.news-h5-detail__header`：sticky `top:0; z-index:15`，`min-height: 52px; padding: 4px 8px; gap: 8px`，`--nw-surface-glass` + `blur(14px)`，下边 1px。返回按钮 36×36 圆形透明（`ArrowLeft 20`，`aria-label="返回新闻列表"`）；标题 14/700 单行省略 `flex:1`「资讯详情」；右侧 `div`（`gap:2`）放分享/点赞/收藏，按钮 36×36 圆形，图标 18，`.is-liked`/`.is-saved` → `--nw-accent`；点赞计数 9px `max-width:30px` 省略。`aria-label`：`分享新闻`、`点赞新闻/取消点赞`、`收藏新闻/取消收藏`，点赞与收藏带 `aria-pressed`。

### 3.13 详情内容区

容器 `.news-h5-detail`：`min-height:100%`，`padding-bottom: calc(70px + safe-bottom)`，底 `--nw-surface`。

| 区段 | 规格 |
| --- | --- |
| 封面 | 宽 100%，`max-height: 260`，`cover`，底 `--nw-surface-sunken` |
| kicker | `padding: 16px 18px 0; gap:8`；10px `--nw-faint`，首项分类 `--nw-accent`/700 |
| 标题 | `margin: 7px 18px 0`；25/800/-0.6px/1.38 |
| 作者行 | `margin: 14px 18px 0; padding-bottom:14`；下边 1px；`gap:9`；头像 31 圆 `linear-gradient(135deg, accent-solid, accent-deep)` 白 12/800 首字；名 11px；副行 9px `--nw-faint`（`约 {n} 分钟读完`/`优质内容`）；字号按钮高 28、`padding: 0 10`、圆角 14、边 1px、`600 11px/1 Georgia`、`A+`/`A-` |
| AI 摘要 | `margin: 16px 18px 0; padding:14`；边 1px；圆角 8；底 `linear-gradient(135deg, accent-soft, surface)`；头部 `Sparkles 15`+「智能摘要」12/800+右上角标「AI 生成」（`padding:2px 6px; radius 3; 底 accent-soft; 8/700; 字距 .4`）；正文 `margin-top:9`、13/600/1.72；要点每条 `padding-left:13`、4×4 圆点（`top:7; left:2`、`accent-solid`）、11/1.65 `--nw-ink-2` |
| 正文 | `padding: 6px 18px 0`；段落 `margin: 16px 0 0`；16/1.92、`text-align: justify`；`.is-large-text` → 18/2（仅正文） |
| 摘要兜底 | `.news-h5-detail__summary-only`：`padding:14; radius 6; background --nw-bg; 12px --nw-muted`；文案「当前来源只提供摘要，原文将在来源同步后继续呈现。」 |
| 标签 | `margin: 20px 18px 0; gap:7`；`padding: 5px 9px; radius 12; background --nw-bg; 10px --nw-ink-2`；文本 `#{tag}` |
| 反馈块 | `margin: 22px 18px 0; padding:16; radius 8; background --nw-bg`；居中；H2 14px「这篇内容对你有帮助吗？」；副行 10px `--nw-faint`「你的反馈会帮助改进推荐质量。」；两按钮高 34、`padding: 0 12`、圆角 17、边 1px、11px `--nw-ink-2`（`ThumbsUp 16`+「更多此类」/`ThumbsDown 16`+「减少此类」）；结果行 `margin-top:9`、10px `--nw-accent`，`role` 按成败切换 |
| 相关阅读 | `margin: 22px 18px 0`；H2 15px「继续阅读」；每项 `padding: 12px 0`、下边 1px、`gap:10`；分类 9/700 `accent`、标题 13/650/1.5、摘要 10/1.5 两行截断 `--nw-muted`；配图 82×62 圆角 5 |
| 相关错误 | `.news-h5-command-error`：`margin: 12px 18px 0`，10px `--nw-danger-strong`，`role="status"` |

### 3.14 底部操作条

`div.news-h5-detail__actionbar`：`fixed; left/right/bottom:0; z-index:20`；`grid; repeat(4,1fr)`；`min-height: 54px`；`padding-bottom: env(safe-bottom)`；`--nw-surface-glass` + `blur(16px)`；上边 1px。
按钮 `flex center; gap:5`，10px，`--nw-ink-2`，透明底；**首个（点赞）固定 `--nw-accent`**。文案：点赞 `{计数>0 ? 计数 : "点赞"}`；收藏「收藏」/「已收藏」（选中 `.is-liked`）；分享「分享」；`Aa`（`700 15px/1 Georgia`）+「字号」（`aria-label="调整字号"`）。网格恒为 4 列：`onShare` 缺省时分享按钮不渲染、第 4 列留空（H5 恒注入分享，正常为 4 个按钮）。

### 3.15 评论组件

`section.news-h5-comments[aria-label="评论"]`：`margin: 26px 18px 0; padding-top:18`；上边 1px；`scroll-margin-top: 62px`。
头部：`gap:12`，两端对齐；左 `MessageCircle 17`+「评论」16/800+计数徽标（`min-width:20; padding:1px 6px; radius 9; 底 accent-soft; 10/700; accent`）；右 9px `--nw-faint`「理性讨论，尊重事实」。
输入卡 `form.news-h5-comments__composer`：`margin-top:14; padding:13; radius 9; 底 --nw-bg`；头部头像 30 圆（渐变底、11/800、「我」）+ 标题 11px（「写下你的看法」/「回复 @{name}」）+「取消回复」9px `accent`；textarea 宽 100%、`min-height:64`、`margin-top:10`、`padding: 10px 11px`、边 1px、圆角 7、12/1.6、底 `--nw-surface`、`resize:vertical`、`maxLength=300`，聚焦换边 `accent` + `0 0 0 3px glow-soft`；底栏两端对齐：`{len}/300` 9px `--nw-faint` + 「发布」高 30、`padding: 0 13`、圆角 15、`accent-solid`、白 11/700、`Send 14`，禁用 `opacity:.45`。
评论行：`padding: 14px 0`，下边 1px，`gap:10`；头像 30 圆；头部作者 11px + 「回复 @{name}」9px `accent` + 时间 `margin-left:auto` 9px `--nw-subtle`（`Intl.RelativeTimeFormat("zh-CN")` 分→时→天）；正文 `margin-top:6`、13/1.7、`white-space: pre-wrap`、`overflow-wrap: anywhere`；行底 `gap:14`，按钮 `min-height:30; margin:-7px 0; padding:0 2`、9px `--nw-faint`，点赞已选 `.is-liked` → `accent`；动作 = 点赞（`Heart 14` + 计数或「赞」，`aria-pressed`）/回复（`Reply 14`）/删除（`Trash2 14`，仅 `authorId==="viewer"`）。
「查看更多评论」宽 100%、高 36、`margin-top:4`、圆角 18、边 1px、11px `--nw-ink-2`，加载中文案「加载中…」且 `disabled`；`hasMore` 为假时按钮消失。动作错误 `.news-h5-comments__error` 10px `--nw-danger-strong`，`role="alert"`。

### 3.16 助手 · 会话列表

`div.news-h5-assistant`：`height:100%; overflow:auto`，底 `--nw-bg`，隐藏滚动条。
头部高 76，`padding: calc(10px + safe-top) 17px 8px`，`align-items: flex-end`；H1 23px「阅读助手」；副行 11px `--nw-muted`（演示「今天有 4 条重要更新」/加载「正在同步会话」/离线「连接暂不可用」/在线「{n} 条未读更新」或「会话已同步」）；右侧创建按钮 36→44、圆角 8、`accent-solid`、白 `Plus 20`，无 service 且非演示时 `disabled`。
搜索框 `label.news-h5-assistant__search`：高 38→44，`margin: 8px 16px 12px`，边 1px，圆角 7，底 `--nw-surface`，`Search 17` + 13px 输入，占位「搜索助手」。
统计卡（仅演示）：`margin: 0 16px 18px; padding:14; radius 8; 底 accent-deep` 白字，`grid 2 列; gap:12`，列间 `1px solid #ffffff21`；指标标签 10px `--nw-on-deep-2`+图标 15，数值 22px（`margin: 8px 5px 0 0`），单位 9px（「246 篇内容」「1.7 小时」）；底行按钮跨两列、高 33→44、圆角 5、底 `#ffffff12`、10px（`CalendarClock 16`+「下一轮 18:00」+ 右 `ChevronRight 16`）。
分区头：`padding: 0 17px 8px`；H2 14px「会话」；右侧「全部已读」10px `accent`（仅演示）。
会话行 `button.news-h5-agent-row`：`min-height:78; padding: 12px 7px`，下边 1px，`gap:11`，`position:relative`；头像 44×44 圆角 8 底色 `agent.accent`（内联）首字 15/700；名称 14px + 时间 9px `--nw-faint`（24h `hh:mm`）；摘要 11px `--nw-ink-2` 单行省略、`margin: 6px 0 4; padding-right:20`；描述 9px `--nw-faint`；未读徽标绝对定位 `right:7; top:39`、`min-width/height:18`、圆角 9、`accent-solid`、白 9px。
新建卡：`margin: 17px 16px 24px; padding:12`，`1px dashed --nw-line-strong`，圆角 7，`Bot 21` + 「创建阅读智能体」11px + 「配置一个独立的阅读主题」9px `--nw-muted` + `ChevronRight 18`，整体 `--nw-accent`。

### 3.17 助手 · 会话线程

`div.news-h5-chat`：纵向 flex，`overflow:hidden`，底 `--nw-surface-sunken`。
头部高 `calc(58px + safe-top)`、`padding: env(safe-top) 10px 0`、底 `--nw-surface-soft`、下边 1px、`gap:8`；返回/设置按钮 34×34 透明（`ArrowLeft 21`/`Settings2 20`）；头像 34×34 圆角 6 底色 = accent 首字 12/700；名称 14px；副行 9px `--nw-faint`；状态点 6×6 `--nw-success`（「工作中」/「已暂停」）。
消息区 `flex:1; overflow:auto; padding: 15px 12px 18px`；日期分隔居中 9px `--nw-faint`「今天」`margin-bottom:14`。
用户气泡：`max-width:80%; margin-left:auto; 底 accent-soft; 12/1.6; padding: 9px 11px; radius 7; margin-bottom:13`。助手气泡：`max-width:92%; padding:0; flex; gap:8`，头像 30×30 圆角 6，气泡体 `--nw-surface` + 边 1px + `border-radius: 3px 7px 7px 7px` + `padding: 9px 11px`。系统气泡 `margin: 0 auto 13`，底 `--nw-surface-hover`，`--nw-ink-2`。
流式光标 `.news-h5-stream-caret` 2×12 `accent-solid`、`margin-left:3`、`vertical-align:-2px`、`.8s steps(1)` 半周期透明。失败：消息 `status=failed` 只改状态；错误条 `.news-h5-chat__send-error` `margin: 12px 4px; padding: 9px 10px; radius 5; 底 danger-soft; 字 danger-strong; 10px`，`role="alert"`。
简报卡：`margin-left:38`，边 1px，圆角 7，底 `--nw-surface`；卡头高 39、`padding: 0 11`、下边 1px、左「早间增量简报」10/700 `accent`+`Sparkles 15`、右 9px（08:31）；徽标「高影响」`padding: 2px 5px; radius 3; 底 danger-soft; 8px`；标题 14/1.4（`margin: 8px 0 6`）；正文 10/1.65 `--nw-ink-2`；展开区 `.news-h5-digest__analysis`（`margin-top:10; padding-top:10; border-top:1px`，段间距 8）；指标行 `margin-top:10; gap:10; 9px --nw-muted`（`FileText 14`+「7 个来源」、`ShieldCheck 14`+「可信度 91%」、`Clock3 14`+「3 分钟」）；卡脚高 41、上边 1px、右对齐 `gap:7`、按钮高 27、`padding: 0 9px`、圆角 4、9px，首按钮 `accent-solid`+白（「完整分析」/「收起分析」），次按钮「继续追问」。
建议动作卡：`margin: 10px 0 13px 38px; width: calc(100% - 38px); padding:10`，边 1px，圆角 6，`BellRing 16`（`--nw-warning`）+「建议动作」9px + 副行 9px `--nw-ink-2`。
输入栏：`min-height:58; padding: 7px 8px calc(7px + safe-bottom)`，底 `--nw-surface-soft`，上边 1px，`align-items:flex-end; gap:6`；`label` 容器 `flex:1; min-height:37; 边 1px; radius 6; 底 --nw-surface`；textarea 12px/17px、`padding: 9px 10px`、无边框、`rows=1`，占位「问问助手」；发送按钮 35×35、圆角 6、`accent-solid`、白 `Send 18`，禁用时底 `--nw-surface-active`，禁用条件 `!draft.trim() || isSending || 会话离线`。H5 用 `title`（返回/助手设置/发送）而非 `aria-label`，其它端应改用无障碍标签。

### 3.18 日程编辑器（助手设置 Sheet）

`div.news-h5-sheet-backdrop`（`fixed; inset:0; z-index:30; 底 --nw-overlay; 底部对齐`）> `.news-h5-sheet.news-h5-sheet--schedule`（宽 100%、`max-height: min(88vh, 760px)`、圆角 `8 8 0 0`、底 `--nw-surface`、`max-width:430; margin:0 auto`、`padding:0`）。
头部 `min-height:68; padding: 0 16px`，下边 1px；「助手设置」15px + 副行 10px `{name} · 资料与阅读调度`；关闭 34×34。主体 `overflow:auto; padding: 0 16px 18px`。
资料区 `.news-h5-profile-fields`：`grid; gap:12; padding: 14px 0 16; border-bottom 1px`；6 个字段 = 名称（input）/阅读职责（textarea rows=3）/主题分类/关键词/可信来源/输出风格（select：精简、分析、决策摘要）；label 10/700 `gap:6`；控件 `padding: 9px 10px`、圆角 5、边 1px、底 `--nw-bg`、`font: 11px/1.5`（textarea `min-height:62`、`resize:vertical`），聚焦边 `accent` + `0 0 0 2px glow-soft`。
自动阅读行（`.news-h5-switch-row`，sheet 内 `min-height:48`）：标题 11/700「自动阅读」+ 副行 9px「按策略生成简报与总结」+ 开关。开关 38×22、圆角 11、底 `--nw-surface-active`；滑块 18×18、`left/top:2`、底 `--nw-surface`、`0 1px 2px shadow-color`；选中底 `accent-solid` + `translateX(16px)`；`.news-h5-toggle--compact` 32×19、圆角 10、滑块 15、`translateX(13px)`（每个时段用）。
时区行 `min-height:44; padding-bottom:10`，下边 1px，10/600；`select` 高 34、`max-width:210`、圆角 5、底 `--nw-bg`、10px。
三个分区（每日简报/每周总结/月度复盘）各 `padding: 16px 0; border-bottom`：区头 `min-height:38`（图标 17 + 标题 12px + 副行 9px `--nw-muted`，每周/每月右侧带开关）；时段行 `grid: 32px / 1fr / 36px; gap:9; min-height:42`（紧凑开关 + `input[type=time]` 高 36 圆角 5 11px + 删除 36×36，仅剩 1 条时禁用 `opacity:.35`）；「添加时段」宽 100%、高 36、`margin-top:8`、`1px dashed --nw-line-strong`、圆角 5、底 `--nw-surface-soft`、色 `accent`、10px，≥12 条禁用 `opacity:.45`；星期组 `grid 7 列; gap:6; margin: 12px 0 9`，按钮 `aspect-ratio:1`、圆角 5、边 1px、11px，选中 → 边 `accent`、底 `accent-soft`、色 `accent`、700（`aria-pressed`）；`.news-h5-schedule-field` `min-height:42` 两端对齐 10/600，`input` 宽 132 高 36；每月日期 `min=1 max=28`，宽度 92 +「日」。
调度规则 `.news-h5-cron-preview`：`padding-top:16`，标题 11px，每条 `code` `min-height:30; margin-top:6; padding: 0 9px; radius 4; background: accent-solid`，左 10px 类型（每日/每周/每月）+ 右 9px `--nw-subtle` 表达式。校验/保存错误 `padding:9; radius 5; 底 danger-soft; 边 1px --nw-line; 字 danger-strong; 10px`。
底部 `padding: 12px 16px calc(12px + safe-bottom)`，上边 1px，底 `--nw-surface`；两按钮高 40、`flex:1`、边 1px、圆角 6；保存按钮 `border-color/background: accent`、白字、「保存设置」/「保存中」，禁用条件 `pending || 校验未过 || 无名称 || 无职责`，`opacity:.55`。
数据约束：时段最多 12；新增时段从 10:00 起按 30 分钟找空位；6 条校验文案见 §4.5。

### 3.19 助手弹层基类（创建智能体）

遮罩同 3.18；面板 `max-height:82vh`、`padding: 0 16px calc(16px + safe-bottom)`、圆角 `8 8 0 0`、底 `--nw-surface`、`box-shadow: 0 -10px 32px accent-glow-soft`、`max-width:430`。头部 `min-height:68`、标题 15px、副行 10px、关闭 34×34。label `flex column; gap:7; margin-top:15; 11/700`；输入 宽 100%、边 1px、圆角 6、底 `--nw-bg`、`padding:10`。信息条 `margin-top:15; padding:11; radius 6; 底 --nw-bg; 色 accent`（标题 11px、副行 9px）。底部 `gap:9; margin-top:20`，按钮高 40、`flex:1`、圆角 6，末位 `accent-solid` 白字。
文案：标题「创建阅读智能体」/副行「一个智能体负责一种稳定的阅读能力」/字段「名称」「阅读目标」/调度说明「每日 08:30 / 18:00，周五总结，每月复盘」/按钮「取消」「创建」或「创建中」/失败「智能体创建失败，请检查连接后重试」。

### 3.20 精选（AI Store）列表

`div.news-h5-store`（`height:100%; overflow:auto`，底 `--nw-bg`）> 头部 + 可选搜索 + `nav[aria-label="AI Store 分类"]` + `main` + Skill 弹层。
头部 `min-height: calc(70px + safe-top)`、`padding: env(safe-top) 16px 0`、底 `--nw-surface`；H1 22px「AI Store」+ 10px `--nw-muted`「扩展助手的阅读与行动能力」；搜索开关 38×38 圆角 5（`Search 20`/`X 20`，`aria-label`「搜索 AI Store」/「关闭搜索」）。
分类条：高 44，`padding: 0 12`，`grid 3 列`，下边 1px，底 `--nw-surface`；项 `flex center; gap:5`、11px `--nw-ink-2`、底边 2px 透明；选中 → 底边 `accent`、文字 `accent`、700；三项 = AI 产品 `Boxes 16` / Skills `Wrench 16` / MCP `PlugZap 16`。
主体 `padding: 12px 14px calc(28px + safe-bottom)`；分区头 `min-height:44` 两端对齐下边 1px，H2 14px（当前分类名）+ 右「{n} 项」9px `--nw-muted`。
条目 `article`：`min-height:122; padding: 15px 3px; gap:11`，下边 1px；主按钮透明无边框左对齐 `flex:1`（`aria-label="查看 {name}"`）；图标 45×45 圆角 7 白字（product/skill → `accent-solid`，mcp → `deep-3`，有 `iconUrl` 则铺满）；名称 13px（`margin: 1px 0 3`）；类型 8px `--nw-muted`（AI 产品/Skill/MCP）；描述 10/1.5 `--nw-ink-2`（空则「暂无描述」）；元信息 8px `--nw-muted` `gap:7`（`Download 11`+安装量、定价、协议、健康状态）。
动作按钮 `min-width:48; min-height:28; padding: 0 8; radius 5`，9px：`install-product` → 「安装」实心；`uninstall-product` → 「卸载」`.is-installed`（底 `accent-soft`、字 `accent`）；`installed-skill` → 「已安装」+`CheckCircle2 13` 且 `disabled`；`select-skill-artifact` → 「版本」+`PackageCheck 13`；`view-only` → 只读文本「目录」（`min-width:42; min-height:28`、9px `--nw-ink-2`）；pending → `LoaderCircle 13.is-spinning` 且 `disabled`。
「加载更多」宽 126、`min-height:34`、`margin: 18px auto 0`、边 1px `--nw-line-strong`、圆角 5、`accent`、10px，加载中前置旋转环 +「正在加载」；每页 20 条。变更错误 `.news-h5-store__error` 10px `--nw-danger-strong` 居中 `role="alert"`。

### 3.21 精选详情 / 3.22 Skill 版本弹层

详情：底 `--nw-surface`；头部 `min-height: calc(58px + safe-top)`、`padding: env(safe-top) 12px 0`、下边 1px、返回 38×38 圆角 4、标题 14px「条目详情」+ 右侧占位 `span`。主体 `max-width:720; margin: 0 auto; padding: 26px 18px calc(38px + safe-bottom)`。Hero `flex; gap:15`：图标 58×58 圆角 7（product/skill → `accent-deep`，mcp → `deep-3`）；类型 10/700 `accent`；名称 23/1.35（`margin: 4px 0 8`）；描述 12/1.65 `--nw-ink-2`。属性表 `dl` `margin-top:27; border-top 1px`，行 `min-height:45` 两端对齐下边 1px、12px（`dt` `--nw-ink-2`、`dd` `--nw-ink` 600）；行序：定价、评分、安装量、连接协议、健康状态（缺失即不渲染）。标签 `margin-top:20; gap:7`、`padding: 5px 8px; radius 4; 底 sunken; 字 accent; 10px`。动作区 `margin-top:28`，按钮/只读区宽 100%、`min-height:44`、圆角 5、`accent-solid` 白 12px；已安装 → 底 `--nw-surface-hover`、字 `accent`。
Skill 弹层：遮罩 `fixed; z-index:90`；面板 `max-height:76vh`、圆角 `8 8 0 0`、`box-shadow: 0 -16px 44px accent-glow`、`role="dialog"` + `aria-modal`。头部 `min-height:68; padding: 13px 16px`，H2 15px「选择 Skill 版本」+ 副行 9px（条目名）+ 关闭 34×34。版本行 `min-height:58; padding: 8px 2px`，下边 1px，两端对齐（版本号 12px + 调用类型 9px `--nw-muted`；右「安装」10px `accent` 或 artifact 状态）；非 published 或安装中 `disabled`。空态「暂无可用版本」`margin: 50px 0; text-align:center; 10px`；状态「正在读取版本」（`min-height:180` + 旋转环）/「版本列表暂不可用」。列表内边距 `8px 16px calc(20px + safe-bottom)`。

### 3.23 我的（账户）总览

`div.news-h5-account.is-{light|dark}`（`height:100%; overflow:auto`，底 `--nw-bg`）> `header>h1`（`min-height: calc(64px + safe-top)`、`padding: env(safe-top) 16px 0`、底 `--nw-surface`、H1 22px「我的」）+ `main`（`padding: 12px 14px calc(28px + safe-bottom)`）。
资料行 `button.news-h5-profile`：宽 100%、`min-height:104; padding: 15px 3px`、下边 1px、`gap:12`；头像 56×56 圆角 7 底 `accent-solid` 白 18/700（中文取首字、ASCII 取前 2 位大写，空则 `U`）；名称 16px（`margin: 0 0 4`）；联系行 10px `--nw-ink-2` 单行省略（email ?? username ??「未提供联系信息」）；身份 8px `--nw-muted`（「演示身份」/「SDKWork IAM」）；右 `ChevronRight 18` `--nw-muted`。
双卡 `section.news-h5-availability`：`margin: 14px 0 20px; grid 2 列; gap:9`；卡 `min-height:58; padding:10; gap:8; 边 1px; radius 6; 底 --nw-surface`；卡 1「订阅」+「专业版」/「账户中心」，卡 2「本月节省」+「24.6 小时」/「查看用量」，标签 10px、副行 8px `--nw-muted`。
分组 `section.news-h5-account-group`（`margin-top:17`）：`h3` 10px `--nw-ink-2`（`margin: 0 0 7`）+ 行。行 `button.news-h5-account-row`：宽 100%、`min-height:49; padding: 0 11px; gap:9`，下边 1px，底 `--nw-surface`，首/末行裁圆角（`6 6 0 0`/`0 0 6 6`）；图标盒 28×28 圆角 4 底 `--nw-surface-sunken`（图标 16）；标签 10px `flex:1`；值 8px `max-width:48%` 单行省略 `--nw-muted`；`ChevronRight 15` `--nw-faint`。
四组内容：**内容与数据**（我的收藏〔数量/「查看」〕、阅读历史〔数量/「查看」〕、离线内容〔数量〕、智能体用量〔「本月」〕）、**偏好设置**（设置〔「主题 · 通知 · 隐私」〕）、**账号与安全**（账号安全〔「修改密码」〕、登录设备〔「{n} 台」/「当前会话」〕、帮助与支持〔「帮助中心」〕、关于〔「0.1.0」〕）。
页脚：`min-height:68; margin-top:21; padding-top:12`，上边 1px，两端对齐；退出按钮高 34、`padding: 0 8`、圆角 4、透明底、`--nw-danger-strong`、10px、`LogOut 15`（「退出登录」/「正在退出」/「退出演示账户」）；版本行 8px `--nw-muted`「SDKWork News 0.1.0」（演示追加「 · 演示环境」）。
未登录/演示已退出：`section.news-h5-login`（`margin: 28px 0; padding: 20px 17px`，边 1px，圆角 7，底 `--nw-surface`）；图标盒 36×36 圆角 5（底 `accent-soft`、色 `accent`）+ H2 15px（「登录 SDKWork News」/「演示账户已退出」）+ 副行 9px（「使用 SDKWork IAM 账号继续」/「本机偏好与内容数据仍保留」）；表单 `gap:12`、label 10px、input 高 40 圆角 5 13px、提交高 40 圆角 5 `accent-solid` 白 12px；错误 10px `--nw-danger-strong`，`role="alert"`。

### 3.24 我的二级页

容器 `height:100%; overflow:auto`，底 `--nw-bg`；头部 `min-height: calc(58px + safe-top)`、`padding: env(safe-top) 10px 0`、sticky `z-index:5`、`grid: 40px / 1fr / 40px`、下边 1px、底 `--nw-surface`；返回 36×36（`ArrowLeft 20`，`aria-label="返回我的"`）；标题 16px 居中省略；右侧 `span[aria-hidden]` 保持对称。主体 `padding: 14px 14px calc(30px + safe-bottom)`。
面板 `.news-h5-account-panel` / `.news-h5-account-content-list`：边 1px、圆角 7、底 `--nw-surface`、`overflow:hidden`，兄弟间 `margin-top:12`；面板标题 `padding: 14px 14px 8px`、13px。表单 `padding:14; gap:12`、label 10px `--nw-ink-2`、input 高 42 `padding: 0 11` 圆角 5 12px（disabled → 底 `--nw-bg` + 字 `--nw-muted`）、提交高 40 圆角 5 `accent-solid` 白 11px；头像块 58×58、`margin: 18px auto 2px`、圆角 7、底 `accent-solid`。
结果消息 10px `--nw-accent` 居中（`.is-error` → `--nw-danger-strong`）。订阅卡 `padding: 20px 17px`、边 1px `--nw-line-strong`、圆角 7、底 `accent-soft`；`PRO` 徽标 `padding: 3px 6px; radius 3; 底 accent-deep` 白 8/700；标题 19px；明细行 `padding: 7px 0` + 上边 1px、9px，`dd` `accent` 600。指标行 `min-height:44; margin: 0 14px`，上边 1px，10px。内容列表项 `min-height:76; padding:12; gap:10`，下边 1px；图标盒 32×32 圆角 5；标题 11/1.45；副行 8px 省略；删除按钮 34×34。危险按钮 `min-height:42; margin-top:14`、边 1px、圆角 6、底 `--nw-surface`、`danger-strong`、10px。设备行 `min-height:66; padding: 11px 12px; gap:10`（图标盒 34×34；名 10px；副 8px；「当前设备」8px `accent`；退出按钮 34×34）。FAQ `summary` `padding: 15px 13px` 10/650，`p` 9/1.7。外链 `min-height:44; padding: 0 13px`、边 1px、圆角 6、`accent` 10/650 + `ExternalLink 15`。关于页居中（标 58×58 圆角 7 `accent-solid` 24/750；名 16px；`dl` 行 `min-height:42` 上边 1px 9px）。用量页大数 28px + 「小时已节省」9px，`padding: 7px 14px 18px`，色 `accent`。空态 `min-height:340`（图标 25 + `p` 10px）。
11 个标题（`detail.tsx:40-52`）：关于 SDKWork News、登录设备、帮助与支持、阅读历史、离线内容、个人资料、我的收藏、账号安全、设置、订阅与方案、智能体用量。

### 3.25 设置中心

H5 设置页**不画像素**：`settings.tsx` 只组装 News 目录 + 运行时，渲染全权交给共享 `@sdkwork/settings-mobile-react`（`SdkworkSettingsMobile`，标题「设置」、`showSearch`、必传 `onBack`），并用 `settings.css` 把 14 个 `--sdk-color-*` 映射到 `--nw-*`（画布/面板/弱面板/边框/弱边框/主文/次文/弱文/品牌/品牌软/危险/危险软/警告/警告软）。
共享中心规格：头部 `min-height:56`、`padding: calc(safe-top + 8px) 12px 8px`、底 `--nw-surface`、下边 `--nw-line-soft`、返回 40×40 圆；标题 18/700/1.25、副行 12/1.35；主体 `padding: 12px 12px 28px`（详情态顶 8）；搜索高 40、边 1px、圆角 10、占位「搜索设置」；分组 `gap:18`（组标题 12/600 `--nw-muted`、容器圆角 12 底 `--nw-surface`）；二级入口行 `min-height:56; padding: 10px 14; gap:12`（图标盒 34×34 圆角 9 底 `accent-soft` 色 `accent`；标题 15/600；描述 12px 省略；右「›」22px）；设置行 `min-height:54; padding: 10px 14; gap:10`（标题 15/600、描述 12/1.4、控件区 `max-width:55%` 右对齐）；开关 44×26 圆角 999 `padding:3`（关 → `--nw-line`，开 → `accent`；滑块 20 白、`translateX(18px)`、150ms）；选择行值为 14px `--nw-ink-2` 单行省略 + chevron；选择弹层全屏 `z-index:60`、遮罩 `rgba(16,24,40,.42)`、面板圆角 `18 18 0 0`、`max-height:72vh`、180ms 自下 12% 滑入、标题 16/700、关闭 32 圆、选项 `min-height:52; padding: 0 18`、15px（选中 → `accent` + 600 + 右侧勾，`radiogroup`/`radio`）；操作行右 chevron，破坏性行标题与箭头染 `--nw-danger-strong`。
脏值与保存条：`manual` 段脏值会出现「有未保存的更改」条（`padding: 10px 12px calc(safe-bottom + 10px)`、上边 1px、底 `--nw-surface`），按钮 `min-height:42; padding: 0 16; radius 9; 14/600`（主按钮 `accent` 白字「保存」/「正在保存…」，次按钮「放弃」，`aria-live="polite"`）；行底渐变 + 入口标题旁 6×6 `accent` 圆点（`aria-label="Unsaved"`）。加载「正在加载设置…」；错误「无法加载设置」+ 描述 +「重试」（`role="alert"`）；空搜索「没有匹配的设置」。`auto` 段（外观/语言/通知/存储/阅读）改动即写；`manual` 段（隐私/高级）累积到保存条。
News 目录（决定分组与顺序）：**账户(10)** 个人资料(10)/账户安全(20)/**订阅与用量(30)**，自有行：登录设备、退出登录（破坏性）、订阅与方案、本月效率；**通用(20)** 外观(10)/语言与地区(20)/语音(30)；**隐私(30)** 隐私(10, manual)，自有行：智能体学习偏好（manual）；**阅读与智能(35，News)** 阅读与摘要(10, auto)，自有行：AI 摘要（默认开）；**通知(40)** 通知(10, auto)，自有行：突发新闻、智能体简报、免打扰时段（默认开，受通知总开关联动禁用）；**存储(50)** 存储(10)，自有行：仅 Wi-Fi 下载（默认开）；**高级(60)** 高级(10, manual)；**关于(70)** 关于(10)，版本号由 `version="0.1.0"` 注入。
主题相关在「外观」页：`appearance.theme`（跟随系统/浅色/深色）、`appearance.accent`（科技蓝/青空蓝/星云紫/极光绿/晨曦橙）、`appearance.font-size`（小/中/大）。H5 通过 `onThemeChange` 回传根组件 → 写 localStorage → 重设根属性；`onLanguageChange` 只写 `document.documentElement.lang`。
**未挂载的样式**（`account.css` 中存在但无任何 TSX 渲染，禁止照抄）：`.news-h5-theme-preview*`、`.news-h5-theme-swatch*`、`.news-h5-account-toggle`、`.news-h5-account-choice`。

## 4. 交互契约清单

「静默」= H5 当前无任何反馈；其它端应按 §6.4 补齐提示，而不是复制静默。

### 4.1 主导航

| 动作 | H5 行为 |
| --- | --- |
| 点 tab | `setTab` + `setSecondaryPage(false)`；tab 栏立刻恢复；选中项换色 + 填充 + 光点 |
| 切 tab 后旧状态 | 条件渲染导致卸载：回某 tab 时恢复默认视图（首页=推荐频道无搜索、精选=AI 产品、我的=总览） |
| 进二级页 | `onSecondaryPageChange(true)` → 整条 tab 栏不渲染 |
| 从二级页返回 | `onSecondaryPageChange(false)` → 恢复 tab 栏并回到进入前的 tab |
| 二级页点 tab | 不可能（已隐藏） |

### 4.2 首页

| 动作 | H5 行为 |
| --- | --- |
| 点搜索 | 顶栏图标切 `X`、`aria-expanded=true`，下方插入表单并 `autoFocus` |
| 点关闭搜索 | 表单移除、图标回 `Search`；输入内容保留在 state |
| 提交搜索 | 回车或「搜索」→ 清频道、写 query；分区标题 `“{query}”的结果`，顶部出现 `“{query}”的搜索结果` +「清除」。**表单不会自动收起**（`news.tsx:174`、`295` 的 `submitSearch` 是死代码，表单用的是 `410` 那个只调 `onSearch` 的实现），只有顶栏 X 能收起 |
| 提交空搜索 | query 置空（等价清除），回到「最新动态」 |
| 点「清除」 | 清空 query 与频道 → 推荐 +「最新动态」，同时退出热榜 |
| 点频道 | 清 query、切 channel、重拉第一页；退出热榜；标题 `{频道}频道` |
| 点「推荐」 | 清空频道与 query |
| 点「热榜」 | `showRanking=true`，主体换热榜卡，频道条「热榜」高亮 |
| 点话题 chip | 以该词直接搜索（不打开表单） |
| 点 Hero/卡片 | 打开详情并隐藏 tab 栏；`Enter`/`Space` 等价 |
| 点收藏 | `stopPropagation`，乐观切换 `aria-pressed`；pending 换旋转环并禁用；失败静默 |
| 滚到底 | **无分页**：只展示第一页（`PAGE_SIZE=20`），`canLoadMore` 未挂载 UI |
| 首屏加载 | 状态块替换 Hero/话题/分区标题/列表（四者仅在 ready 时渲染） |

### 4.3 详情

| 动作 | H5 行为 |
| --- | --- |
| 点返回 | 清空选中项并恢复 tab 栏；字号与分享错误随之丢弃 |
| 点赞 | `toggleLike`，`aria-pressed` 切换，图标填充；头部与底部共享状态；计数 0 时底部「点赞」 |
| 收藏 | `toggleFavorite`，图标填充；底部「收藏」/「已收藏」 |
| 分享成功 | 先 `shareArticle()`（`navigator.share`，否则 `clipboard.writeText("title\ntext\nurl")`）再 `recordShare()` |
| 分享失败 | 「分享失败，请重试」（`role="alert"`，在反馈块结果行）；期间按钮禁用 + 旋转环 |
| 切字号 | 正文 16/1.92 → 18/2；头部 `A+`/`A-`、底部 `Aa`；`aria-label` 在「放大字号」/「恢复标准字号」间切换 |
| 提交反馈 | 成功「反馈已提交，将用于优化后续推荐」；失败「反馈提交失败，请重试」；pending 两按钮禁用；结果行 `role` 切换 |
| 点相关阅读 | 直接替换当前详情（不新增返回栈），tab 栏保持隐藏 |
| 相关加载失败 | 「相关新闻暂不可用」（`role="status"`） |
| 详情加载失败 | 保留「资讯详情」头，主体「新闻详情加载失败」+「重试」 |

### 4.4 评论

| 动作 | H5 行为 |
| --- | --- |
| 输入 | 实时 `{len}/300`；空白时「发布」禁用（`opacity:.45`） |
| 发布成功 | 清空输入与回复目标；新评论合并到列表头部且 `publishedCount+1`（不整页刷新）；失败保留内容并由 `actionError` 报错（`role="alert"`） |
| 点回复 | 卡头变「回复 @{name}」+「取消回复」；提交带 `parentId` |
| 点取消回复 | 恢复「写下你的看法」 |
| 点赞评论 | `aria-pressed` 切换 + `is-liked` 染色；计数 0 显示「赞」 |
| 删除自己的评论 | 仅 `authorId==="viewer"` 显示，点击即删 |
| 查看更多评论 | 追加下一页；期间「加载中…」+ 禁用；无更多时按钮消失 |

### 4.5 助手

| 动作 | H5 行为 |
| --- | --- |
| 点会话行 | 打开会话并隐藏 tab 栏；头部显示智能体名 +「工作中」/「已暂停」 |
| 返回会话列表 | 恢复 tab 栏 |
| 发送消息 | 先插入乐观用户气泡并清空输入；失败把该条标 `failed` 并显示「消息发送失败，请检查连接后重试」（`role="alert"`） |
| 流式输出 | 气泡内 2px 闪烁光标，状态 `streaming`，结束替换为完整文本 |
| 输入为空/离线 | 发送按钮禁用（空文本、发送中、会话离线） |
| 搜索助手 | 按 `名称 + description` 本地过滤；无结果「未找到匹配的助手」 |
| 点「全部已读」 | 演示态所有 `unreadCount` 归零（线上无此动作） |
| 新建智能体 | 需名称 + 阅读目标才可提交；失败「智能体创建失败，请检查连接后重试」 |
| 打开助手设置 | 打开日程 Sheet；改动即时反映到「调度规则」预览 |
| 保存设置 | 仅当无校验问题且有名称/职责可点；失败「保存失败，请检查连接后重试」；成功关闭 |
| 时段操作 | 添加（≤12）、删除（仅剩 1 条禁用）、逐个启停、改时间 |
| 星期选择 | 7 按钮多选（`aria-pressed`），至少 1 天，否则「请至少选择一个每周执行日期」 |
| 月度日期 | 限 1–28，越界提示「月度日期需在 1 至 28 日之间」 |

其余校验文案：每日简报不能设置重复时段 / 请至少启用一个阅读任务 / 请输入有效的执行时间 / 请选择有效的时区。

### 4.6 精选

| 动作 | H5 行为 |
| --- | --- |
| 切分类 | 三 tab 重拉列表，分区标题跟随（AI 产品/Skills/MCP） |
| 搜索 | 提交后关表单；演示态标题 `“{query}”的结果`，线上为分类名 +「{n} 项」 |
| 安装/卸载 | 按钮转旋转环并禁用；成功后文案与配色互换；失败由 `mutationError` 提示（`role="alert"`） |
| Skill 选版本 | 打开弹层；未发布版本禁用；安装完成自动关闭 |
| 加载更多 | 显式按钮，每页 20；加载中「正在加载」+ 旋转环 |
| 打开条目详情 | 隐藏 tab 栏；返回恢复 |
| MCP 条目 | 无操作按钮，只读文本「目录」 |

### 4.7 我的

| 动作 | H5 行为 |
| --- | --- |
| 点资料行/双卡/分组行 | 打开对应二级页并隐藏 tab 栏 |
| 从设置进子页 | `returnToSettings=true`；返回时**回到设置**（不回总览），tab 栏继续隐藏 |
| 退出登录 | 演示：切登录态并显示「演示账户已退出」；线上：`logout()`，按钮「正在退出」 |
| 保存资料 | 演示写本地并提示「资料已更新」；线上 `updateProfile`，失败由消息行报错 |
| 修改密码 | <8 位「新密码至少需要 8 个字符」；两次不一致「两次输入的新密码不一致」；演示「演示环境已完成密码规则校验，不会保存密码」 |
| 清空阅读历史 | 一键清空（无二次确认） |
| 移除收藏/删除下载/退出设备 | 行内按钮即时生效 |

### 4.8 设置

| 动作 | H5 行为 |
| --- | --- |
| 进入设置 | 隐藏 tab 栏；列表态「设置」+ 搜索 + 8 个分组 |
| 点分组行 | 视图内切到该分组详情（标题变为分组名） |
| 返回 | 详情 → 列表；列表 → 关闭设置回我的总览并恢复 tab 栏 |
| 切主题 | 跟随系统/浅色/深色即时生效并写 `sdkwork.news.ui.theme`；系统态注册监听 |
| 切主题色 | 5 色即时生效，重设 `data-news-accent` |
| 切语言 | 写入显式偏好 `sdkwork.news.locale.preference.v1`，立即切换外壳/启动页/设置中心文案并同步 `<html lang>`、`data-news-locale`；未显式选择时自动跟随系统语言 |
| 改 auto 项 | 立即写入，无保存条 |
| 改 manual 项 | 累积脏值：出现保存条 + 行底色 + 入口圆点 |
| 保存/放弃 | 保存中按钮「正在保存…」并禁用，成功清脏；放弃回滚并清脏 |
| 设置内动作行 | 登录设备→`open-devices`、退出登录→`sign-out`、订阅与方案→`open-subscription`、本月效率→`open-usage` |
| 搜索设置 | 实时过滤；无命中「没有匹配的设置」 |

### 4.9 全局

系统深色切换仅在 `appearance=system` 时跟随并同步 `meta[theme-color]`；≥700px 进入 430px 画框；卡片/Hero 支持 `Enter`/`Space`，全局 `:focus-visible` 2px 环，设置选择弹层支持 `Esc`；启动先显当前语言的「SDKWork 头条 / 正在为你准备今日资讯」+ 旋转环，bootstrap 失败显「服务暂不可用」（文案随检测/显式语言切换）；触屏按压 = 卡片底 `--nw-surface-soft`、图标按钮底 `--nw-surface-sunken`、chip 变色、Hero 图 `scale(1.02)`、设置行底 `--nw-surface-hover`。

## 5. 屏幕清单与路由

H5 无 URL 路由，是状态机：`tab`（4）× `secondaryPage`（bool）+ 各包内部状态。

| 屏幕 | tab | 层级 | 标题 | tab 栏 |
| --- | --- | --- | --- | --- |
| 首页信息流 | 首页 | 一级 | 顶栏「SDKWork 头条」+ 日期 | 显示 |
| 搜索态 / 搜索结果 / 热榜 | 首页 | 一级变体 | 同上；分区「“{query}”的结果」/「今日热榜」 | 显示 |
| 资讯详情（含加载/失败） | 首页 | 二级 | 「资讯详情」 | 隐藏 |
| 助手会话列表 | 助手 | 一级 | 「阅读助手」 | 显示 |
| 助手会话 | 助手 | 二级 | 智能体名称（如「市场雷达」） | 隐藏 |
| 创建智能体 Sheet | 助手 | 弹层 | 「创建阅读智能体」 | 隐藏（继承） |
| 助手设置 Sheet | 助手 | 弹层 | 「助手设置」 | 隐藏（继承） |
| 精选目录（含搜索态） | 精选 | 一级 | 「AI Store」 | 显示 |
| 条目详情 | 精选 | 二级 | 「条目详情」 | 隐藏 |
| Skill 版本弹层 | 精选 | 弹层 | 「选择 Skill 版本」 | 隐藏（继承） |
| 我的总览 / 登录态 | 我的 | 一级 | 「我的」 | 显示 |
| 11 个我的二级页 | 我的 | 二级 | 关于 SDKWork News / 登录设备 / 帮助与支持 / 阅读历史 / 离线内容 / 个人资料 / 我的收藏 / 账号安全 / 设置 / 订阅与方案 / 智能体用量 | 隐藏 |
| 设置中心（列表 / 分组详情） | 我的 | 二级 / 三级（视图内） | 「设置」/ 分组名（如「外观」） | 隐藏 |
| 设置选择弹层 | 我的 | 弹层 | 该设置项标题 | 隐藏（继承） |

二级页 5 类入口：资讯详情、助手会话、精选条目详情、我的 11 页、设置中心。`tab` 归属只决定"返回后回到哪个 tab"，不决定标题。弹层 5 个（创建智能体、助手设置、Skill 版本、设置选择、评论内嵌）。没有独立页面承载搜索、热榜、评论——全部内联。

## 6. 与其它端的对齐要求

### 6.1 三级对齐

**L1 视觉令牌级（必须逐值一致，不接受近似）**
① 5 套 accent × 两套主题的 `accent`/`accent-solid`/`accent-soft`/`accent-line`/`accent-deep`/`glow`，以及 dark 的 `accent-solid` 与 light 同色这一事实；② `bg`/`surface`/`surface-soft`/`surface-sunken`/`surface-hover`/`surface-active`/`surface-glass`（含 alpha）；③ `ink`/`ink-2`/`muted`/`faint` 与 `line`/`line-strong`；④ `overlay`/`hero-overlay` 与三档阴影色；⑤ 默认 accent=`blue`、appearance=`system` 及其解析与实时跟随；⑥ 字体栈顺序；⑦ 关键尺寸：tab 栏 58+safe、操作条 54、Hero 圆角 10 与比例 1.55、缩略图 104×78、正文 16/1.92、详情标题 25px、桌面画框 430px。

**L2 组件形态级（结构与信息层级一致，像素可 ±2px 并按平台字体度量微调）**
① 每屏信息顺序（详情：kicker → 标题 → 作者行 → AI 摘要 → 正文 → 标签 → 反馈 → 评论 → 相关阅读）；② DOM 语义（Hero 整卡可点；卡片 = 内容区 + 事件隔离的收藏按钮）；③ 四态状态机与本文中文原文，含 `role=alert/status`；④ 选中态信号数量（tab 必须"色 + 填充图标"，光点可降级）；⑤ 二级页隐藏底部导航、返回恢复；设置子页返回回到设置；⑥ 错误必须可见，不允许按钮无响应或无提示；⑦ 文案与标点（全角、空格规则、`“{query}”的` 弯引号）。

**L3 平台差异（允许且应当不同）**
① 底部导航实现：小程序 `tabBar`、Flutter `NavigationBar`、H5 自绘 `nav`；② 图标来源：lucide / 本地资源 / Material `Icons`，语义必须一致（首页=House/home、助手=Bot/smart_toy、精选=Compass/explore、我的=UserRound/person），字形不要求一致；③ 吸顶实现（`sticky` vs `fixed`+占位）不同但停靠位置必须相同（顶栏 58、频道条紧随）；④ 键盘与输入法处理（小程序 `adjust-position`/`cursor-spacing`，Flutter `resizeToAvoidBottomInset`）；⑤ 分享能力（`navigator.share` / `onShareAppMessage` / `share_plus`），失败文案必须一致；⑥ 弹层动效可用平台原生 Sheet，但圆角 `8 8 0 0`、遮罩透明度、安全区留白一致；⑦ 430px 桌面画框仅 H5 桌面预览需要。

### 6.2 判断原则

1. 能落到令牌的一律按 L1；凡本文给了十六进制或 px，就不接受"相近色/近似值"。
2. 以"用户能否察觉"为界：色差 >2% 或尺寸差 >2px 视为可见差异；字重落到平台可用档位（如 650→700）属 L3。
3. 交互结果必须一致，交互路径可不同：不允许"H5 用折叠面板、其它端用弹窗"；允许"小程序返回键 vs 手势返回"。
4. 宁可少一个装饰，不可少一个状态：装饰（光点、动画）可降级并登记；加载/失败/空/禁用/无权限必须齐全。
5. 不复制 H5 缺陷（见 6.4）：对标"有反馈"而不是对标"静默"。
6. 中文文案唯一来源是本文 §3/§4 与 `news-settings` 的 `zh-CN` 消息表；不要在其它端新写近似文案。

### 6.3 已知差异与处置

| 端 | 现状（已核对） | 处置 |
| --- | --- | --- |
| 小程序 | `src/app.json` 的 `tabBar` 为「首页/热榜/专题/我的」，`selectedColor: #e63b2e`、`backgroundColor: #fbfcfa`、`navigationStyle: custom` | **必须改**：tab 集合与顺序按 §3.1；选中色取 `--nw-accent`；光点若无法实现，走"色 + 填充图标"降级并登记 |
| 小程序 | 热榜被做成独立 tab 页（`pages/ranking`） | 基线中热榜是首页内联态；建议合并进首页或至少保证 tab 集合与基线一致 |
| Flutter | `news_mobile_shell.dart` 用 `NavigationBar` 4 destination（`home/smart_toy/explore/person`，outline→rounded 互切） | 语义与"未选中描边→选中填充"已与基线一致；只需核对 label 文案、选中色、高度、安全区 |
| Flutter / 小程序 | 若未建立与 `--nw-*` 同名的令牌表 | 按 §1 建表，禁止组件内写死色值 |
| 所有端 | H5"切 tab 卸载状态"是 React 副作用 | 保留页面状态更自然，属 L3 允许；但必须保证"切 tab 时二级页收起、tab 栏恢复" |

### 6.4 H5 自身缺口（不要对齐，需在其它端补齐）

| 缺口 | 证据 | 建议 |
| --- | --- | --- |
| 首页无分页 UI | `canLoadMore`/`loadMore` 未被 `news.tsx` 引用 | 其它端提供加载更多/无限滚动，失败显示「更多新闻加载失败，请重试」 |
| 收藏失败静默 | `mutationError` 未渲染 | 显示「收藏失败，请重试」/「取消收藏失败，请重试」 |
| 频道与热榜失败静默 | `channelsError`/`trendingError` 未渲染 | 热榜失败提示「实时热榜暂不可用」并保留兜底列表 |
| 提交搜索后表单不收起 | `news.tsx` 中两个 `submitSearch` 未被使用，表单只调 `onSearch` | 各端提交后主动收起表单（或保留但明示状态），并登记差异 |
| 「推荐」缺 `aria-current` | 与其它频道按钮不一致 | 各端统一补上 |
| 助手按钮用 `title` 代替 `aria-label` | `assistant.tsx` | 小程序 `aria-label`、Flutter `Semantics(label:)` |
| 无 reduced-motion 适配 | 仅设置中心有 | 按系统"减弱动态效果"关闭脉冲/旋转 |
| 死 CSS | theme-preview / theme-swatch / account-toggle / account-choice | 不实现 |

## 7. 验收清单

1. 两套主题 × 5 套 accent = 10 组并排截图无色差；`data-*` 驱动切换。
2. 无存储首启解析为系统外观；系统切深色跟随；手动选浅色后不再跟随。
3. tab 栏 4 项顺序/文案/填充/58+safe/玻璃底/1px 上边一致。
4. 首页顺序：顶栏 → 搜索 → 频道条 → Hero → 话题 → 分区标题 → 卡片。
5. 热榜 1–3 名变色、行高、空态文案一致。
6. 四态状态页文案与 `role` 语义一致。
7. 详情：52px 玻璃头、25px 标题、AI 摘要渐变卡、16/1.92 正文、标签、反馈三态、评论、相关阅读、54px 操作条、底部 70+safe 预留。
8. 字号切换只改正文（18/2）。
9. 助手：78px 行高、未读徽标位置、气泡对齐与尖角、流式光标、发送失败提示。
10. 日程：开关 38×22、7 宫格、时段上下限、cron 预览、保存禁用条件与 6 条校验文案。
11. 精选：三分类、图标底色（mcp 用 `deep-3`）、五种动作态、Skill 弹层。
12. 我的：资料行 104px、双卡、四组行、页脚退出、11 个二级页标题逐字一致。
13. 设置：8 分组顺序（News 的"阅读与智能"插在隐私与通知之间）、auto/manual 语义、保存条三种文案。
14. 二级页隐藏底部导航；设置子页返回回到设置。
15. 每个可点元素都有名称、状态（`aria-pressed`/`aria-current`/`aria-expanded`）与 44px 级命中区。
