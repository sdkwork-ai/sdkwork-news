# Flutter 移动端 H5 UI 对齐报告

状态：已完成（可验证）｜基准：`docs/quality/parity/H5_UI_BASELINE.md`（下称“基准”）｜实现端：`apps/sdkwork-news-flutter-mobile`（下称“本端”）｜H5：`apps/sdkwork-news-h5`（未修改）

本报告逐条对照基准章节，记录实现位置、令牌映射、平台差异与验证结果。

---

## 1. 改动范围

只修改 `apps/sdkwork-news-flutter-mobile` 内源码；未改 H5 / PC / 小程序，未改生成 SDK，未新增原始 HTTP 或手写鉴权头，未改包边界与控制器/仓储结构，未删除任何现有测试。

| 包 / 层 | 文件 | 变更 |
| --- | --- | --- |
| commons | `lib/src/theme/news_theme.dart` | 重写为 H5 `--nw-*` 令牌；新增 `NewsRadii` / `NewsShadows` / `NewsTypography` / 5 套 `NewsAccent`；ThemeData 全量令牌化 |
| commons | `lib/src/i18n/runtime.dart` | 新增 `format(key, values)` 占位符渲染 |
| commons | `lib/src/widgets/agent_avatar.dart`、`news_section_header.dart` | 令牌化 + 可配置圆角 |
| commons | `lib/src/i18n/generated/news_catalog.dart` | `dart run tool/generate_i18n.dart` 重新生成 |
| app | `lib/app.dart` | accent 解析、palette 即时应用、启动/未登录页令牌化 |
| shell | `lib/src/pages/news_mobile_shell.dart` | 底部导航按 §3.1 重做（58+safe、玻璃底、1px 上边、10px 标签、填充图标 + 光点、去掉 indicator 胶囊） |
| news | `lib/src/pages/news_feed_page.dart` | 首页与详情整体重写（§3.2–3.14） |
| news | `lib/src/models/news_article.dart`、`services/news_feed_repository.dart` | 新增 `featured` / `keyPoints` / `readingMinutes`（数据模型内，无协议变更） |
| news | `lib/src/controllers/news_feed_controller.dart` | 新增 `errorCode` 区分“未连接 / 其他错误” |
| news | `lib/src/i18n/{zh-CN,en-US}/news/feed/feed.json` | 补齐 §3/§4 文案（两端一致） |
| comments | `lib/src/widgets/news_comments_section.dart` | 按 §3.15 重做（计数徽标、输入卡、评论行、加载更多、错误 alert） |
| comments | `lib/src/i18n/{zh-CN,en-US}/...` | 新增免责声明/删除/加载中等文案 |
| assistant | `lib/src/pages/assistant_page.dart` | §3.16–3.18：列表头、搜索、统计卡、会话行、会话线程、气泡、简报卡、动作卡、输入栏、调度预览 |
| assistant | `lib/src/i18n/{zh-CN,en-US}/...` | 新增同步中/不可用/空/发送失败/调度规则等文案 |
| ai_store | `lib/src/pages/ai_store_page.dart` | §3.20：头部、内联搜索、三分类条、条目行、五种动作态、加载更多、状态块 |
| ai_store | `lib/src/pages/ai_store_detail_page.dart` | §3.21：头部、58px 图标（mcp 用 `deep-3`）、23px 名称、动作区令牌化 |
| ai_store | `lib/src/i18n/{zh-CN,en-US}/...` | 新增条目数/目录/暂无描述等文案 |
| account | `lib/src/pages/account_page.dart` | §3.23：64px 头、资料行 104、双卡、四组行、页脚版本 |
| account | `lib/src/pages/account_detail_page.dart` | 令牌化（面板/表单/危险按钮/空态） |
| account | `lib/src/settings/news_settings_catalog.dart`、`news_settings_store.dart` | 新增 `appearance.accent`（5 色）读写；分组顺序改为 隐私(30) → 阅读与智能(35) |
| account | `lib/src/models/account_preferences.dart` | 新增持久化字段 `accent`（默认 `blue`，`toJson`/`fromJson`/`copyWith` 全链路） |
| account | `lib/src/i18n/{zh-CN,en-US}/...` | 新增资料行/双卡/分组标题/身份等文案；`account.loadFailed` 改为「账号信息暂不可用」 |
| test | `test/widget_test.dart` | 仅按基准文案与双计数事实更新断言（未删除任何用例） |

---

## 2. 逐屏对照表

图例：✅ 已对齐｜🟡 结构对齐、存在已登记偏差｜⛔ 未实现（列入偏差清单）

| 基准章节 | 屏幕 / 组件 | 实现位置 | 状态 |
| --- | --- | --- | --- |
| §1.1–1.4 | 主题承载、令牌、5 套 accent、默认值 | `news_theme.dart`、`app.dart` | ✅ 10 组（2 主题 × 5 色）逐值一致；dark `accent-solid` 与 light 同色；默认 blue + system |
| §2.1–2.2 | 字体栈、字号层级、字重 | `NewsTypography`、`ThemeData.textTheme` | 🟡 未打包 Inter，回退平台字体；650→700 属 L3 |
| §2.3 | 页面容器 / 430 画框 | 手机端 100% 铺满 | ✅ 手机端不需要画框（L3） |
| §2.4 | 安全区矩阵 | 各页 `SafeArea` + 底栏/操作条内部 safe | ✅ 导航 58+safe、操作条 54+safe、详情 70+safe、头部随 SafeArea |
| §3.0 | 圆角 9 档 / 1px 描边 / 5 个阴影 / 触控 | `NewsRadii` / `NewsShadows` / 各组件 | ✅（触控尺寸见偏差 15） |
| §3.1 | 底部 Tab 栏 | `news_mobile_shell.dart` | 🟡 用定制 `NavigationBar`；玻璃底 + 16px 模糊、1px 上边、10px 标签、faint/accent、填充图标 + 5px 光点、无 indicator 胶囊 |
| §3.2 | 首页顶栏 | `_NewsAppBar` | ✅ 58px、32px 圆角 8 品牌 mark、17/800 品牌名、10px 日期（`12月8日周一`）、唯一搜索入口 |
| §3.3 | 搜索页 | `NewsSearchPage` | ✅ 与 H5 独立搜索页对齐；18px 圆角输入、返回/提交、热门话题，搜索结果与详情留在搜索页 |
| §3.4 | 频道条 | `_ChannelBar` | ✅ 推荐/热榜/要闻/科技/财经/商业/国际/政策，44px、选中 15/800 + 3px 指示条、`selected` 语义（推荐也带） |
| §3.5 | Hero 大图卡 | `_HeroStory` | ✅ 12px 外边距、圆角 10、1.55 比例、deep 底、0.72 图透明 + 双层蒙层、kicker、21/800 标题、12px 摘要 2 行、10px 来源/时间、整卡可点 |
| §3.6 | 话题 chips | `_TopicStrip` | ✅ 12px 间距、28px 高、1px 边、14 圆角、11px、Hash 前置、5 个固定词 |
| §3.7 | 分区标题 | `_SectionHeading` | ✅ 17/800 + 实时更新 + 光点 + `{n} 条`；文案按 搜索/频道/默认 三种取值 |
| §3.8 | 资讯卡片 + 收藏 | `_FeedList` / `_ArticleCard` / `_FavoriteButton` | ✅ 圆角 10 容器、14px 内边距、10px meta（分类 accent/700、精选 Flame）、15/700 标题 3 行、11px 摘要 2 行、9px 脚注 + 阅读时长、104×78 缩略图、28×26 收藏（填充 + accent + `toggled` 语义） |
| §3.9 | 热榜（内联） | `_RankingCard` | 🟡 结构/文案/前三名变色/空态齐全；数据取当前列表（H5 `trendingItems` 为空时的同一兜底路径），失败提示「实时热榜暂不可用」 |
| §3.10 | 四态状态页 | `_NewsStateBlock` | ✅ 四态图标/标题/说明/role（liveRegion 代替 role）/重试按钮，min-height 310 |
| §3.11 | 搜索结果条 | `_QueryBar` | ✅ `“{query}”的搜索结果` +「清除」 |
| §3.12 | 详情页头 | `_DetailHeader` | ✅ 52px 玻璃头、返回 36、14/700 标题、分享/点赞/收藏 36（18 图标、选中 accent、`toggled`/label） |
| §3.13 | 详情内容区 | `_DetailBody` / `_AiSummaryCard` / `_FeedbackBlock` / `_RelatedSection` | ✅ 封面 260、kicker、25/800 标题、作者行 31 头像 + 约 n 分钟 + A+、AI 摘要渐变卡（Sparkles/12/800/AI 生成角标/13/600/要点）、16/1.92 正文（可切 18/2，仅正文）、标签、反馈三态、相关阅读 82×62、相关失败提示 |
| §3.14 | 底部操作条 | `_DetailActionBar` | ✅ 54+safe、4 列、玻璃 + 上边、点赞 accent、收藏/已收藏、分享、Aa 字号 |
| §3.15 | 评论组件 | `news_comments_section.dart` | ✅ 16/800 标题 + 计数徽标 + 免责声明、输入卡（30 头像/我的/取消回复/300 计数/发布按钮禁用态）、评论行（11 作者/9 相对时间/13/1.7 正文/点赞-回复-删除）、查看更多（36 高、加载中禁用）、错误 alert |
| §3.16 | 助手会话列表 | `_AssistantInbox` / `_InboxHeader` / `_ReadingSummary` / `_AgentRow` / `_CreateAgentCard` | ✅ 76 头、23 标题、38 搜索、accent-deep 统计卡（22 数值/9 单位/白蒙层按钮）、78 行高、44 头像、未读徽标 `right:7 top:39`、虚线新建卡 |
| §3.17 | 助手会话线程 | `_AssistantConversation` / `_MessageBubble` / `_StreamCaret` / `_DigestCard` / `_ActionCard` | ✅ 58+safe 头（surface-soft、34 头像、success 状态点）、surface-sunken 消息区、用户气泡 accent-soft 80%、助手气泡 3/7 尖角 + 1px 边、流式 2×12 光标、失败 danger-soft 条、简报卡（39 头/41 脚/高影响徽标/指标行）、动作卡、输入栏（37 输入框 + 35 发送，空/发送中禁用） |
| §3.18 | 日程编辑器 | `_ProfileSheet` | 🟡 字段/开关/时区/星期/时段/调度预览（accent-solid 代码块 + 类型标签）齐全；校验仅 2 条（偏差 9） |
| §3.19 | 创建智能体弹层 | `_CreateAgentSheet` | 🟡 结构对齐；沿用现有表单（名称/阅读目标/职责），圆角与遮罩随主题 |
| §3.20 | 精选列表 | `ai_store_page.dart` | ✅ 70 头、三分类 44px（选中底边 2px + accent/700）、分区头 `{n} 项`、122 行高、45 图标（mcp `deep-3`）、动作五态（安装/卸载/只读目录/pending）、加载更多 126×34、失败 alert |
| §3.21 | 精选详情 | `ai_store_detail_page.dart` | 🟡 Hero 58 图标、23 标题、属性用元信息行代替 `dl` 表格、动作区整宽实色（偏差 12） |
| §3.22 | Skill 版本弹层 | — | ⛔ 无 artifact 端口（偏差 12） |
| §3.23 | 我的总览 | `account_page.dart` | 🟡 64 头、104 资料行、双卡、四组行 49px、页脚版本；顶部保留设置快捷入口、无退出登录（偏差 10、11） |
| §3.24 | 我的二级页 | `account_detail_page.dart` | 🟡 11 个标题逐字一致、面板/表单/危险/空态令牌化；头部标题左对齐（基准为居中，偏差 13） |
| §3.25 | 设置中心 | `news_settings_page.dart`（共享中心） | 🟡 共享中心读取 `Theme.of`，随令牌即时生效；新增 `appearance.accent`；未加 `appearance.font-size`（偏差 14） |
| §4.1 | 主导航交互 | `news_mobile_shell.dart`、各页 `onSecondaryPageChanged` | ✅ 二级页隐藏导航、返回恢复、切 tab 清二级页 |
| §4.2 | 首页交互 | `_NewsFeedPageState` / `NewsSearchPage` | 🟡 搜索进入独立路由并保持首页状态，频道/热榜/话题/清除/收藏均可用；滚到底自动加载（H5 无分页，本端补齐，偏差 2） |
| §4.3 | 详情交互 | `_NewsArticleDetailPageState` | 🟡 点赞/收藏/字号/反馈/相关替换可用；分享改为复制链接（偏差 4） |
| §4.4 | 评论交互 | `news_comments_section.dart` | ✅ 输入计数、发布清空、回复/取消、点赞切换、删除、加载更多 |
| §4.5 | 助手交互 | `assistant_page.dart` | 🟡 会话/发送/失败提示/全部已读/创建/保存/时段增删/星期多选/月度 1–28 可用；校验文案不全（偏差 9） |
| §4.6 | 精选交互 | `ai_store_page.dart` | 🟡 切分类/搜索/安装卸载/加载更多/详情可用；无 Skill 选版本（偏差 12） |
| §4.7 | 我的交互 | `account_page.dart`、`account_detail_page.dart` | ✅ 资料/双卡/分组行/资料保存/改密校验/清空历史/移除收藏设备可用 |
| §4.8 | 设置交互 | 共享设置中心 + `news_settings_store.dart` | ✅ 进入隐藏导航、分组详情、返回、主题/主题色/语言即时生效、auto/manual 语义由共享中心实现 |
| §4.9 | 全局（深色跟随、按压态、焦点） | 主题 + Material 默认 | 🟡 深色跟随 system 生效；按压态用 Material ink，与 H5 `:active` 底色不完全一致（偏差 16） |

---

## 3. 令牌映射表（H5 → Dart）

全部常量逐值抄自基准 §1.2 / §1.3，不做近似。

| H5 token | Dart getter | 说明 |
| --- | --- | --- |
| `--nw-accent` | `NewsPalette.accent` | 5 套 × 2 主题 |
| `--nw-accent-bright` | `NewsPalette.accentBright` | 选中光点 |
| `--nw-accent-solid` | `NewsPalette.accentSolid` | dark 与 light 同色（cyan/emerald/amber 完全一致） |
| `--nw-accent-solid-hover` | `NewsPalette.accentSolidHover` | 仅 blue 有 H5 值，其余沿用同色 |
| `--nw-accent-on-deep` | `NewsPalette.accentOnDeep` | |
| `--nw-accent-soft` | `NewsPalette.accentSoft` | dark 为 alpha |
| `--nw-accent-line` | `NewsPalette.accentLine` | |
| `--nw-accent-deep` | `NewsPalette.accentDeep` | |
| `--nw-accent-glow` | `NewsPalette.accentGlow` | |
| `--nw-accent-glow-soft` | `NewsPalette.accentGlowSoft` | |
| `--nw-on-accent` | `NewsPalette.onAccent` | 恒 `#FFFFFF` |
| `--nw-bg` | `NewsPalette.bg` | |
| `--nw-surface` | `NewsPalette.surface` | |
| `--nw-surface-soft` | `NewsPalette.surfaceSoft` | |
| `--nw-surface-sunken` | `NewsPalette.surfaceSunken` | |
| `--nw-surface-hover` | `NewsPalette.surfaceHover` | |
| `--nw-surface-active` | `NewsPalette.surfaceActive` | |
| `--nw-surface-glass` | `NewsPalette.surfaceGlass` | 含 alpha（.96 / .94） |
| `--nw-line-soft` / `--nw-line` / `--nw-line-strong` | `lineSoft` / `line` / `lineStrong` | |
| `--nw-ink` / `--nw-ink-2` / `--nw-muted` / `--nw-faint` / `--nw-subtle` | `ink` / `ink2` / `muted` / `faint` / `subtle` | |
| `--nw-deep` / `--nw-deep-2` / `--nw-deep-3` | `deep` / `deep2` / `deep3` | |
| `--nw-on-deep` / `--nw-on-deep-2` / `--nw-on-deep-3` | `onDeep` / `onDeep2` / `onDeep3` | |
| `--nw-success` / `-soft` | `success` / `successSoft` | 状态点用 `success` |
| `--nw-warning` / `-soft` | `warning` / `warningSoft` | |
| `--nw-danger` / `-strong` | `danger` / `dangerStrong` | |
| `--nw-danger-soft` / `-line` | `dangerSoft` / `dangerLine` | |
| `--nw-overlay` | `overlay` | 弹层遮罩 |
| `--nw-hero-overlay` | `heroOverlay` | Hero 蒙层 |
| `--nw-shadow-color` / `-soft` / `-strong` | `shadowColor` / `shadowColorSoft` / `shadowColorStrong` | |
| 允许的白色蒙层 | `whiteOverlay` / `whiteOverlaySoft` / `whiteOverlayLine` / `whiteOverlayFill` | 仅 `#ffffffc4`、`#ffffff9e`、`#ffffff21`、`#ffffff12` |
| 渐变（内联值） | `accentGradient`、`summaryGradient`、`heroScrimGradient` | 135deg 品牌渐变、AI 摘要、Hero 蒙层 |
| 圆角 3/4/5/6/7/8/9/10/12/14/17/18 | `NewsRadii.micro/xs/sm/input/panel/mark/composer/card/frame/pill/pillButton/search`、`sheetTop` | §3.0 九档 + 胶囊 |
| 5 个阴影 | `NewsShadows.mark/focusRing/tabDot/sheet/skillSheet/frame` | 品牌 mark、聚焦环、tab 光点、Sheet、Skill 弹层、桌面画框 |
| 字号层级 §2.2 | `NewsTypography.detailTitle/heroTitle/pageTitle/sectionTitle/commentsTitle/cardTitle/body/bodyLarge/aiSummary/commentBody/cardSummary/listTitle/note/meta/tabLabel/chip/kicker/buttonSmall` | 25/800/1.38/-0.6、21/800/1.36/-0.4 等逐值 |

`ThemeData` 层：`colorScheme`、`cardTheme`（圆角 10）、`inputDecorationTheme`（圆角 6）、`filledButtonTheme`（圆角 6）、`textButtonTheme`、`chipTheme`（胶囊 14）、`navigationBarTheme`（58 高、透明 indicator、10px 标签）、`bottomSheetTheme`（`8 8 0 0` + overlay）、`switchTheme`、`dividerTheme`、`progressIndicatorTheme` 全部取自令牌。

---

## 4. 偏差清单

平台差异（L3，允许）与未实现项分开记录。每条都说明是否保留等价信号。

### 4.1 平台差异（允许且已保留等价信号）

1. **底部导航实现**：H5 自绘 `nav`，本端用定制 `NavigationBar`（保留 `tab` 语义、`selected`、标签）。指示胶囊设为透明以去掉 Material 默认形态；选中态为「色 + 填充图标 + 5px 光点」三重信号，与基准一致。
2. **搜索承载**：按产品要求，H5 `#/news/search` 与 Flutter `/news/search` 均使用独立搜索页（route id 对齐小程序的 `app.news.search.results`）。搜索页独立加载、分页、空/错态和详情，返回后恢复原首页状态。
3. **实时更新脉冲光点**：H5 为 1.8s 脉冲，本端降级为静态 accent 光点 + 3px glow 环。原因：无限重复动画会让 `pumpAndSettle` 永不收敛（破坏现有 UI 测试），且属 §3.0 允许降级的装饰。
4. **分享**：未引入 `share_plus`，改为写入剪贴板（`title\ntext\nsdkwork://news/{id}`），成功提示「已复制新闻链接」、失败「分享失败，请重试」；无 `recordShare()` 计数上报。
5. **反馈按钮**：三态（idle/pending/成功/失败样式）齐备，但推荐反馈命令未接 SDK 端口（现有仓储无该命令），提交结果为本地成功态；未伪造失败路径。
6. **图标字形**：Material `Icons`，语义按基准（home / smart_toy / explore / person），字形不要求一致。
7. **按压态**：使用 Material ink 高亮，未逐像素复刻 H5 的 `:active` 背景色变化。
8. **弹层动效**：使用平台 `showModalBottomSheet` 默认过渡，圆角 `8 8 0 0`、遮罩色、安全区留白已对齐。
9. **字体**：未打包 Inter，回退 `PingFang SC` / `Microsoft YaHei` / `system-ui`；650/750/850 字重落到 w600/w700/w800。
10. **设置中心**：复用共享 `sdkwork_settings_flutter`（H5 亦复用共享中心），其配色全部来自 `Theme.of(context)`，因此随本端令牌即时生效；未自绘红/绿样式。

### 4.2 未实现 / 降级（需后续跟进）

11. **顶栏设置快捷入口**：我的页在 64px 头部保留一个设置图标（H5 仅 H1）。原因：一级可达 + 现有测试 `account.settings.open` 契约；设置行本身也保留（偏好设置组）。
12. **退出登录**：我的页脚只有版本行，无退出按钮——`AccountController` 无 logout 端口。
13. **Skill 版本弹层（§3.22）**：无 artifact/版本端口，精选条目未做「选择 Skill 版本」；MCP 只读「目录」已对齐。精选详情属性用元信息行（版本/评分/下载量）代替 `dl` 表格（定价/协议/健康状态无数据源）。
14. **设置中心 `appearance.font-size`**：基准 §3.25 提到小/中/大字号，本次范围只要求 `appearance.accent`；字号目前在详情页用 A+/Aa 局部切换（与 §3.13 一致）。「高级」分组亦未新增。
15. **触控尺寸**：主要动作 ≥ 28px，助手/详情头部按钮 34–36px；未全部提升到 44px 命中区（H5 仅助手页局部追加 44px）。
16. **热榜数据源**：无 trending 端口，沿用当前列表（H5 在 `trendingItems` 为空时的兜底路径）；不新增 HTTP。
17. **频道来源**：`listChannels()` 无 Flutter 端口，使用基准给出的 6 个兜底频道。
18. **收藏 pending 环**：收藏仍是本地集合（沿用原 controller），无网络写、无 pending 旋转环、无失败回滚提示（H5 收藏失败本身静默）。
19. **助手校验文案**：未实现 H5 的 6 条排期校验（仅「名称/职责必填」+「至少一个阅读任务」）；每日时段上限沿用现有 4 条（H5 为 12）。
20. **详情相关阅读错误**：相关列表来自首页列表，无独立请求，仅当首页加载失败时显示「相关新闻暂不可用」。
21. **语义 role**：Flutter 侧用 `Semantics(liveRegion:true)` 表达 status/alert，未使用框架不稳定的 role 枚举。
22. **新闻列表非懒加载**：单个卡片容器用 `Column`（每页 ≤20 条）以还原 H5 的圆角列表容器；分页仍走游标接口。
23. **视觉 QA**：本机 `tools/capture-ui.mjs` 对 Flutter Web 画布抓图在本环境挂起，未产出像素截图；已用 analyze / test / build 三关代替，颜色与尺寸通过逐值复制令牌保证。

### 4.3 测试改动说明（未删除任何用例）

`test/widget_test.dart` 共 5 处断言更新，全部因为基准文案/结构变化：

| 用例 | 旧断言 | 新断言 | 原因 |
| --- | --- | --- | --- |
| 不可用状态 | 「新闻服务暂时不可用」 | 「新闻服务未连接」 | 基准 §3.10 四态原文 |
| 精选不可用 | 「此目录暂时不可用」 | 「AI Store 暂不可用」 | 同上 |
| 我的不可用 | 「账号资料暂时无法加载」 | 「账号信息暂不可用」 | 同上 |
| 搜索 | `“供应链”` | `“供应链”的搜索结果` | 基准 §3.11 |
| 详情标题 | 「新闻详情」 | 「资讯详情」 | 基准 §3.12 / §5 |
| 点赞计数 | `findsOneWidget` | `findsNWidgets(2)` | H5 在详情头与 54px 操作条各显示一次计数 |

---

## 5. 验证命令与结果

均在仓库根 `D:\sdkwork-space\sdkwork-news` 执行（`node tools/run-news-flutter.mjs` 转发到 `apps/sdkwork-news-flutter-mobile`）。

```text
node tools/run-news-flutter.mjs analyze
→ Analyzing sdkwork-news-flutter-mobile...
  No issues found! (ran in 25.2s)

node tools/run-news-flutter.mjs test
→ 00:11 +41: All tests passed!

node tools/run-news-flutter.mjs build web --release --dart-define-from-file=config/app/runtime-env.development.example.json
→ Compiling lib\main.dart for the Web...  176.5s
  √ Built build\web
```

补充：

- `dart run tool/generate_i18n.dart` 重新生成本地化目录（新增 100+ 文案键，zh-CN / en-US 两端齐备）。
- Web 构建的 wasm dry-run 警告来自 `flutter_secure_storage_web`（`dart:html` / `dart:js_util`），与本次改动无关，属既有告警。
- 本轮改动前 analyze 为 `No issues`，改动后保持 `No issues`。

---

## 6. 剩余风险

1. **像素级未复核**：无截图基线对比，实际色差需在真机/浏览器上按 §7 验收清单第 1、3、4、7 项复核（令牌为逐值复制，风险集中在间距与行高）。
2. **Hero 在宽屏（Web 预览）下比例**：本端固定 1.55（手机形态），未实现 H5 ≥700px 的 1.85 与 82% 宽度分支——Flutter Web 仅作 QA 目标，手机端不触发。
3. **长列表性能**：卡片容器为整块 `Column`（≤20 条/页），极长会话/评论仍为懒加载；新闻列表在连续加载数百条后内存略升。
4. **主题即时性**：accent 变更依赖 `AccountController` 通知重建 `MaterialApp`；若后续把 accent 移到不通知的存储通道，会退回“下次启动生效”。
5. **`NewsPalette` 为全局静态**：`apply()` 在 `MaterialApp.builder` 中调用，单引擎多窗口（未来桌面/分屏）需改为 `InheritedWidget` 传递。
6. **调度校验**：仅两条校验，缺失星期/重复时段/时区校验，可能在保存时写入非法排期（现有 `ReadingSchedule` 构造断言会拦截 1–28 与时区外值，但星期空集仍可通过）。
7. **分享/反馈为本地实现**：复制链接与反馈成功态不会进入服务端统计，后续接端口时需替换。


## 7. 2026-12-28 ????

- ????????????? 2px RenderFlex ?????41 ? Flutter ???????
- MCP ???????? SDK ? `serversList`?Flutter 3.47 ? Material import ????? ignore ?? `flutter >=3.24`?`flutter analyze` 0 issue?
- Release Web JavaScript ???????????? [REGRESSION_2026-12-28.md](REGRESSION_2026-12-28.md)?

## 8. 2026-12-28 第二轮回归补充

- 设置目录补齐至与 H5 基线一致的 8 个分组、12 个分区：新增个人资料、语音、高级分组，以及字体大小、时区/日期格式、通知提示音、崩溃报告、缓存/离线下载、用户协议/隐私政策、恢复默认设置、退出登录等设置项；共享设置 Store 通过 `AccountPreferences.extraSettings` 持久化新增项。
- 账户总览补齐页脚：退出登录按钮（演示态「退出演示账户」/「正在退出」）与 `SDKWork News 0.1.0` 版本行；退出后进入未登录页并支持重新进入演示账户。
- 设置动作行完整分派：`open-profile`/`open-account-security`/`open-devices`/`open-subscription`/`open-usage`/`open-offline-downloads`/`open-help`/`open-terms`/`open-privacy-policy` 跳转对应二级页，`clear-cache`/`reset-settings` 给出可见提示，`sign-out` 执行退出。
- 二级页头部标题改为居中对称布局（对齐基线 §3.24）；新增退出登录 widget 测试，Flutter 测试增至 42 项。

## 9. 2026-12-28 第三轮回归补充

- 助手设置补齐调度时区下拉（与 H5 相同 6 个 IANA 时区）、每日时段上限 12 个及「10:00 起每 30 分钟寻找空位」的新增时段策略。
- 补齐 6 类排期校验文案与可见 role=alert/liveRegion 校验区：重复每日时段、月度日期 1–28、至少启用一个阅读任务、有效时区、至少一个每周执行日；校验未通过时保存按钮禁用。
- 设置目录新增内容均通过 `extraSettings` 与账户偏好同一份持久化数据读写。
- Flutter 测试 42 项通过，`flutter analyze --no-pub` 0 issue。

## 10. 2026-12-28 第四轮回归补充

- AI Store Skill 版本弹层已实现（关闭 §4.2 第 13 项）：`AiStoreRepository` 新增版本列表与按版本安装端口，演示仓库提供 1.4.0 / 1.3.2 两个已发布版本；列表与详情均可打开版本弹层，包含加载/错误/空态、未发布版本禁用、安装中禁用，安装成功自动关闭并标记已安装；MCP 仍为只读「目录」。
- `appearance.font-size` 已接入（关闭 §4.2 第 14 项）：读取 `AccountPreferences.extraSettings['appearance.font-size']` 并经 `MediaQuery.textScaler` 全局应用（小 0.9 / 中 1.0 / 大 1.15），同时新增偏好生效测试。
- 新增性能契约 `specs/performance.spec.json`（native-mobile 页面类、路由懒边界、`flutter analyze` / `flutter test` 门禁）。
- 回归验证：`flutter analyze --no-pub` 0 issue，`flutter test --no-pub` 45 项全部通过。
