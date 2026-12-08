# 微信小程序端 H5 UI 对齐审计报告

状态：只读审计（未修改任何源码）｜审计对象：`apps/sdkwork-news-mini-program` 本轮未提交改动（`git diff` + 未跟踪文件）｜基准：`docs/quality/parity/H5_UI_BASELINE.md`（唯一事实来源）｜实施方报告：`docs/quality/parity/MINI_PROGRAM_PARITY_REPORT.md`（作为被审计声明，不视为证据）

> **2026-12-08 处置回填**：P0×2、P1×3 与 P2-21/P2-22 已在第二轮修复，详见 `MINI_PROGRAM_PARITY_REPORT.md` §8。
> 修复后重新验证：`typecheck` 退出 0、`test` 17 通过、`build:mini-program` 通过。
> 仍保留：P1-4（`hover-class` 真机按压反馈待验证）与若干 P2（图标尺寸 −2～−8px、stickyTop 1px、reduced-motion）。

## 0. 审计口径

1. **换算前提（已按主代理更正）**：本轮 WXSS 有意使用 `px`，与 H5 的 `px` 一比一。实测全仓 `src/**/*.wxss` 中 **0 处 `rpx`**（命令：递归扫描 `\brpx\b` 无命中），因此全部按"1px = 1px"逐值比对；仅当出现 `rpx` 时才按 `1rpx = 0.5px @375` 折算。**本次没有需要用 rpx 折算的项。**
2. **判定阈值**：尺寸/字号偏差 >2px（或 >1rpx）计入缺陷表；≤1px 的差异只在正文注明，不计条数（例：`feed` 频道条 `stickyTop = statusBar + 58`，顶栏实际高度为 `statusBar + 58 + 1px border`，差 1px）。
3. **审计方式**：静态源码审计（WXML/WXSS/TS/PNG 像素/测试脚本），未启动微信开发者工具模拟器与真机；因此"视觉结果"结论均为源码级推断，凡需渲染才能确认的项目统一列入 §4。
4. **实际执行的验证命令**（只读，均在 `apps/sdkwork-news-mini-program` 下执行，执行后 `git status` 无新增文件）：

```bash
pnpm typecheck            # tsc --noEmit，无输出，退出码 0
node --test tests/*.test.mjs
#   ℹ tests 16   ℹ pass 16   ℹ fail 0
pnpm build:mini-program   # project:routes + verify:config + tsc，退出码 0
#   routes: 7 / root pages: 6 / subpackage pages: 1 / tabs: 4
#   mini-program config and host boundaries verified
```

5. 图标像素级核对（Pillow 读 PNG）：`src/assets/tabbar/*.png` 均为 81×81，主色为 `#1d4ed8`（光）/`#7fb1ff`（暗，选中）与 `#8b99ac`（光）/`#7c7f88`（暗，未选中）。

## 1. 结论

**对齐度：85%**（按下列维度加权；折算约 151 / 178 个可判定检查点通过，逐项证据见 §2 与 §3）。

| 维度 | 权重 | 得分 | 判据 |
| --- | --- | --- | --- |
| ① 令牌数值（§1.2/§1.3，light 47 + dark 47 + 5 accent × 10 × 2） | 20% | 100% | 逐值比对无偏差；dark `accent-solid` 与 light 同色（blue 例外）规则正确；dark 未覆盖 `on-accent` 按继承白处理 |
| ② 令牌应用与主题链路（§1.1/§1.4/§4.9） | 12% | 55% | 手动 light/dark/accent 生效；**系统跟随整条链路失效（P0-1）**；tab 图标色不随 accent（P1-1） |
| ③ 字号/行高/字重/字距/圆角/间距（§2.2/§3.0） | 15% | 97% | 全站 9 档圆角、字号层级、字重集合（含 650）与基准一致 |
| ④ 关键尺寸与安全区（§1.1⑦/§2.4） | 13% | 82% | 58/54/70/safe、Hero 1.55、104×78、25px、82×62 全中；**底部预留重复计算（P1-2）**、若干图标 −3～−8px |
| ⑤ 结构与信息层级（§3.1-3.15/§3.23-3.25，§6.1 L2①） | 15% | 86% | 三段主顺序全对；缺 7 个元素（评论/反馈/发布图标、reason 行、分组图标等） |
| ⑥ 交互契约（§4.2-4.4/§4.8） | 15% | 83% | 搜索/收藏/热榜/字号/反馈/评论主体到位；**详情重试死链（P0-2）**、设置动作行占位（P1-3）、相关阅读新增栈（P1-7） |
| ⑦ 中文文案逐字（§6.1 L2⑦） | 5% | 96% | 60 余条文案中 2 条不一致（版本行、关于行）+ 1 条缺省略号 |
| ⑧ 平台正确性（可编译/可运行/按压反馈） | 5% | 70% | 可编译可跑、测试全绿；`:active` 按压态依赖（P1-4）与 5 项渲染风险 |

**阻塞项数量：P0 = 2 条**（必须先修，否则"对齐"不成立）；**P1 = 7 条**；**P2 = 22 条**；合计 **31 条**。

一句话结论：**L1 令牌数值与主要几何是真对齐（不是近似）**，问题集中在"主题链路的系统分支"和"错误/动作路径的可恢复性"，以及一批以 `px` 计的图标尺寸偏差。

## 2. 缺陷清单

### 2.1 P0（阻塞）

| 编号 | 屏幕 | 问题 | 基准值 | 实际值 | 文件:行 | 修复建议 |
| --- | --- | --- | --- | --- | --- | --- |
| P0-1 | 全局 / 主题 | `app.json` 未声明 `darkmode`，导致"跟随系统深色"整条链路失效：`getAppBaseInfo().theme` 拿不到 `dark`，`wx.onThemeChange` 永不触发 | §1.4「`system` 解析 `matchMedia` 命中→dark；仅 `appearance==='system'` 注册 change 监听」；§4.9「系统深色切换跟随」 | `appearance=system` 永远解析为 light；系统切深色小程序不变；`themeTargets` 广播分支永不执行 | `src/app.json:16-30`（window 段无 `darkmode`）；`src/bootstrap/chrome.ts:66-69`、`156-170` | 在 `app.json` 增加 `"darkmode": true`（可选配 `themeLocation`），真机验证 `onThemeChange` 后深色即时跟随；保留 `wx.setBackgroundColor` 兜底 |
| P0-2 | 资讯详情 | 详情加载失败后「重试」按钮点击无任何反应（死链） | §4.3「详情加载失败：保留『资讯详情』头，主体『新闻详情加载失败』+『重试』」；§6.2⑥「不允许按钮无响应或无提示」 | 失败路径只写 `status:'error'`，`article` 仍为 `undefined`；`retry()` 仅在 `article` 存在时才重载，因此点击空操作 | `src/subpackages/news/pages/article/index.ts:240-245`（对比 `157-162` 未保存 id、`312-316` 只写 status） | 在 `data` 保存 `articleId`（`onLoad` 内），`retry()` 用该 id 调 `loadArticle`；或 error 分支直接重发 `loadArticle(this, this.data.articleId)` |

### 2.2 P1（重要偏差）

| 编号 | 屏幕 | 问题 | 基准值 | 实际值 | 文件:行 | 修复建议 |
| --- | --- | --- | --- | --- | --- | --- |
| P1-1 | 底部 tabBar | 选中图标颜色写死为 blue，4/5 套 accent 下"图标色 ≠ 标签色"，与"选中=颜色+填充"契约冲突 | §1.3 五套 accent × 两主题全量；§3.1 选中三项信号"颜色+填充+光点"；§6.2「色差 >2% 视为可见差异」 | 图标 PNG 像素主色固定 `#1d4ed8`（light 选中）/`#7fb1ff`（dark 选中）；cyan/violet/emerald/amber 下标签为对应 accent，图标仍为蓝 | `src/assets/tabbar/*-active.png`、`*-dark-active.png`（实测像素）；`src/custom-tab-bar/index.wxml:18` | 首选：改用 `currentColor` 可控的 CSS 原语/字体图标；次选：按 5 accent × 2 主题 × 2 态生成图标，在 `packages/sdkwork-news-mp-shell/src/navigation/tabs.ts` 增加 accent 维度并让 WXML 选路；最低限度须在报告登记"非 blue 降级为光点+文字色" |
| P1-2 | 首页/热榜/专题/我的/详情/设置 | 底部预留被叠加计算，多出 24px 且安全区被计两次 | §2.4：tab 栏 `58+safe`；详情 `70+safe`；我的主内容底留白 `28+safe`；设置保存条 `10px 12px calc(safe+10px)` | `.nw-safe-bottom`(24+safe) 与 `.nw-tabbar-space`(58+safe) 同时渲染 → 82+2×safe；详情 `padding-bottom:70+safe` 之外再叠 24+safe → 94+2×safe；设置页额外 24px | `src/app.wxss:315-318`、`321-324`；`src/pages/feed/index.wxml:243-244`、`ranking:51-52`、`topics:38-39`、`profile:123-124`、`src/subpackages/news/pages/article/index.wxml:253`、`src/pages/settings/index.wxml:143` | tab 根页只保留 `.nw-tabbar-space`；详情删除正文末尾 `.nw-safe-bottom`（70+safe 已含）；设置页删除 `.nw-safe-bottom`（`.settings-savebar-space:74px` 已覆盖 62+safe） |
| P1-3 | 设置中心 | 4 个动作行（登录设备 / 退出登录 / 订阅与方案 / 本月效率）全部只弹「该设置将在正式版本开放」 | §4.8「设置内动作行 → `open-devices` / `sign-out` / `open-subscription` / `open-usage`」 | 动作未分派，统一占位 toast；「退出登录」这类破坏性动作可点但无实际行为、无破坏性提示 | `src/pages/settings/index.ts:118-120`；动作定义 `apps/sdkwork-news-common/packages/sdkwork-news-settings/src/catalog.ts:192-232` | 从 binding 暴露 `metadata.action` 并按 4 个语义分派；无数据源的 action 应像 D7 一样从目录隐藏（当前"可见可点但占位"是最差解） |
| P1-4 | 全站 | 所有按压态只用 `:active` 伪类；微信官方《体验》评分明确要求"避免使用 `:active`，改用 `hover-class`"，部分内核/机型不触发 | §4.9「触屏按压 = 卡片底 `--nw-surface-soft`、图标钮底 `--nw-surface-sunken`、chip 变色」；§6.2「宁可少一个装饰，不可少一个状态」 | 卡片 / 图标按钮 / chip / 设置行 / 我的行 / `.tap` 的按下反馈均为 `:active`；若伪类不生效则整站无按压反馈 | `src/app.wxss:350-352`、`427-429`、`627-631`、`850-852`；`src/pages/settings/index.wxss:111-113`；`src/pages/profile/index.wxss:150-152` | 给可点 `view` 补 `hover-class="is-pressed"`（含 `hover-stay-time`），把背景/透明度规则挂到该类；保留 `:active` 兜底；验收需 Android 真机确认 |
| P1-5 | 首页顶栏 | 搜索图标 12px，基准 20px（−8px） | §3.2「图标未展开 `Search 20`、展开 `X 20`」；§3.3 表单内 `Search 17` | `.nw-i-search` 12×12（柄 6×1.6px）；`--large` 18px 只用于空态；顶栏与表单共用 12px 变体 | `src/app.wxss:651-670`；`src/pages/feed/index.wxml:28`、`34` | 新增 20px 变体给顶栏、17px 变体给表单；`--large` 保留给状态页（基准 23px） |
| P1-6 | 资讯详情·评论 | 「查看更多评论」加载中可被连续点击，重复拉取同一页并重复追加 | §4.4「查看更多评论：追加下一页；期间『加载中…』+ 禁用」 | 处理函数只校验 `commentsThreadId`/`commentHasMore`，不校验 `commentLoadingMore`；按钮仅视觉 `.is-disabled`，未 `disabled` | `src/subpackages/news/pages/article/index.ts:210-215`；`src/subpackages/news/pages/article/index.wxml:217-221` | 早退条件补 `|| this.data.commentLoadingMore`；同时给按钮加 `aria-disabled` |
| P1-7 | 资讯详情·相关阅读 | 点相关阅读用 `navigateTo` 新增页面栈，基准要求"直接替换当前详情，不新增返回栈" | §4.3「点相关阅读：直接替换当前详情（不新增返回栈），tab 栏保持隐藏」 | 每点一次 push 一层；返回需多按一次；原详情的字号/分享错误状态残留 | `src/subpackages/news/pages/article/index.ts:221-229` | 页内 `setData` 切换 id 后重跑 `loadArticle`，并重置 `isLargeText`/`feedbackMessage`/`related` |

### 2.3 P2（次要 / 可排期）

| 编号 | 屏幕 | 问题 | 基准值 | 实际值 | 文件:行 | 修复建议 |
| --- | --- | --- | --- | --- | --- | --- |
| P2-1 | 资讯详情·头部 | 分享/点赞/收藏图标偏小 | 图标 18 | `font-size:16px` 文本字形 | `src/subpackages/news/pages/article/index.wxss:43-46` | 提到 18px（文本字形可按视觉补 1px 光学补偿） |
| P2-2 | 资讯详情·操作条 | 四列图标偏小 | 图标 18 | `font-size:15px` | `src/subpackages/news/pages/article/index.wxss:677-680` | 提到 18px |
| P2-3 | 首页 Hero | kicker 火苗偏小 | `Flame 12` | `.nw-i-flame` 9×9 | `src/app.wxss:757-764`；`src/pages/feed/index.wxml:148` | 提供 12px 变体 |
| P2-4 | 首页/热榜 | 热榜头右侧图标偏小且为文本箭头 | `TrendingUp 19`、`--nw-accent` | `↗` 文本 16px | `src/app.wxss:1018-1023`；`src/pages/feed/index.wxml:85`、`ranking/index.wxml:28` | 提到 19px 并统一字形 |
| P2-5 | 资讯详情·评论 | 评论头缺 `MessageCircle` 图标 | §3.15 头部左 `MessageCircle 17` +「评论」16/800 | 只有「评论」与计数徽标 | `src/subpackages/news/pages/article/index.wxml:125-131` | 补 CSS 原语气泡图标 17px（与评论入口语义一致） |
| P2-6 | 资讯详情·反馈 | 两个反馈按钮缺图标 | `ThumbsUp 16` / `ThumbsDown 16` | 纯文本「更多此类」「减少此类」 | `src/subpackages/news/pages/article/index.wxml:105-116` | 补 16px 拇指原语 |
| P2-7 | 资讯详情·评论 | 发布按钮缺 `Send 14` 图标 | §3.15「『发布』… + `Send 14`」 | 纯文本「发布」/「发布中」 | `src/subpackages/news/pages/article/index.wxml:153-159` | 补发送图标；「发布中」为新增文案，需在报告偏差清单登记 |
| P2-8 | 资讯详情 | 点赞/收藏 4 个按钮缺 `aria-pressed` | §3.12「点赞与收藏带 `aria-pressed`」 | 仅 `aria-label` 随状态切换 | `article/index.wxml:14-31`（头部）、`256-274`（操作条） | 补 `aria-pressed="{{liked}}"` / `"{{saved}}"`（小程序支持该属性透传） |
| P2-9 | 资讯详情 | 点赞 pending 无禁用视觉与语义 | §3.0「失败/加载需可读状态」 | 有 `likePending` 守卫但按钮无 `is-disabled`/`aria-disabled`，连点无反馈 | `article/index.ts:430-450`；`article/index.wxml:14-22`、`257-265` | pending 时加 `.is-disabled`（opacity .45）与 `aria-disabled` |
| P2-10 | 设置中心 | `picker` 未绑定 `value`，弹层初始高亮恒为第 1 项 | §3.25「选中 → `accent` + 600 + 右侧勾」 | 打开总是高亮首项（当前值在别处时不符） | `src/pages/settings/index.wxml:97-107` | 传 `value="{{indexOf(item.options, item.value)}}"`（在 TS 侧预算 `optionIndex` 字段） |
| P2-11 | 设置中心 | 分组入口图标丢弃模型数据，退化为统一方块 | §3.25「图标盒 34×34 圆角 9 底 `accent-soft` 色 `accent`」（每分组语义图标） | `.settings-nav__glyph` 为通用 11×11 描边方块；模型 `item.icon` 未使用 | `src/pages/settings/index.wxml:58-60`；模型字段见 `sdkwork-settings-mini-program/src/projection/model.ts`（`navigation[].items[].icon`） | 按 `item.icon` 映射 CSS 原语图标；缺映射时保留方块但登记 |
| P2-12 | 设置中心 | manual 脏值行缺"行底色"信号 | §3.25/§4.8「出现保存条 + 行底色 + 入口圆点」 | 只有入口 6×6 圆点；`settings-row` 无 `item.dirty` 类 | `src/pages/settings/index.wxml:77-83`；`src/pages/settings/index.wxss:176-187` | 行加 `{{item.dirty ? 'is-dirty' : ''}}`，配 `background: linear-gradient(90deg, var(--nw-accent-glow-soft), transparent)` |
| P2-13 | 设置中心 | 加载文案缺结尾省略号 | §3.25「正在加载设置…」 | 「正在加载设置」 | `src/pages/settings/index.wxml:18` | 改回逐字一致 |
| P2-14 | 我的 | 56px 头像首字恒为 `U`，未按名称推导 | §3.23「中文取首字、ASCII 取前 2 位大写、空则 `U`」 | `initials` 初值 `"U"`，`loadProfile/applyCounts` 从不更新；名称为「本机读者」 | `src/pages/profile/index.ts:84`（初值）、`192-231`（无赋值） | 名称确定后按基准规则计算 `initials`（→「本」） |
| P2-15 | 我的 | 页脚版本行与「关于」行文案不一致 | §3.23 页脚「SDKWork News 0.1.0」；分组行标签「关于」+ 值「0.1.0」 | 「SDKWork 头条 0.1.0」；行标签「关于 SDKWork 头条」 | `src/pages/profile/index.wxml:120`；`src/pages/profile/index.ts:225` | 版本行改 `SDKWork News {version}`；行标签改「关于」（若坚持品牌名，需在报告登记） |
| P2-16 | 首页/搜索 | 卡片缺 `reason` 推荐理由行，且 Port 契约无该字段 | §3.8「`reason` 行：`margin-top 6; padding-left 8; border-left 2px accent-line`，10/1.5 `--nw-accent`」 | 卡片无 reason 节点；`NewsItem` 无 `reason` 字段（H5 `NewsItem.reason?` 有） | `packages/sdkwork-news-mp-core/src/contracts.ts:30-42`；`packages/sdkwork-news-mp-news/src/view-models.ts:3-14`；`feed/index.wxml:195-222` | 契约加可选 `reason?: string`，卡片按基准补行（无数据不渲染） |
| P2-17 | 首页顶栏 | 搜索按钮缺 `aria-expanded` | §3.2「`aria-label`『搜索新闻』/『关闭搜索』+ `aria-expanded`」 | 只有 `aria-label` | `src/pages/feed/index.wxml:12-29` | 补 `aria-expanded="{{searchOpen}}"` |
| P2-18 | 全局 / 深色 | 输入占位色与原生控件未 token 化 | §0.1「颜色一律来自 `--nw-*`」；§3.25 选择弹层需随主题 | 无 `placeholder-class/placeholder-style`；`picker`/`textarea` 为原生组件，深色下仍按系统浅色渲染（未开 darkmode 时永远浅色） | `src/app.wxss`（无 placeholder 规则）；`settings/index.wxml:97`；`article/index.wxml:145-152`；`feed/index.wxml:35-44` | 统一加 `placeholder-class="nw-placeholder"` 并给 `--nw-subtle` 色；picker 主题依赖 P0-1 修复后随系统（仍非应用主题，需登记） |
| P2-19 | tabBar | 组件内用 `var(--nw-*, 硬编码)` 兜底，兜底值只覆盖 light+blue | §0.1 禁止硬编码 | 4 处 fallback hex | `src/custom-tab-bar/index.wxss:15`、`27`、`33`、`57` | 去掉 fallback（变量由 `page`/主题类保证），或在兜底处只用 `currentColor` |
| P2-20 | 共享层 | 新导出 `formatReadMinutes`/`truncate` 无调用方；卡片阅读时长缺省值「3 分钟」与详情「优质内容」口径不一 | §3.13「约 {n} 分钟读完 / 优质内容」 | 死代码 2 个；`readLabel` 无数据时显示「3 分钟」（伪造数值） | `packages/sdkwork-news-mp-commons/src/format.ts:8-14`；`packages/sdkwork-news-mp-news/src/view-models.ts:66` | 删除未用导出；`readLabel` 无 `readMinutes` 时不渲染该段 |
| P2-21 | 测试 | 测试未覆盖自定义 tabBar 的深色图标绑定；`aria-current` 仅靠人工核对 | 需防止"图标成对但 WXML 不选暗色"的回归 | `route-projection` 只校验 tabs.ts 的成对声明 + 文件存在；`theme-projection` 只校验 `{{themeClass}} {{accentClass}}` 字符串 | `tests/route-projection.test.mjs:31-40`；`tests/theme-projection.test.mjs:62-84` | 增加断言：`custom-tab-bar/index.wxml` 同时出现 `darkIconPath`/`darkSelectedIconPath` 与 `themeClass === 'nw-theme-dark'` |
| P2-22 | 文档 | 报告 D17 与代码不一致（称"WXML 不支持 `aria-current`"，但 WXML 已使用） | 报告需为事实 | 代码 `aria-current="{{index === selected ? 'page' : false}}"` 存在 | `MINI_PROGRAM_PARITY_REPORT.md:196`；`src/custom-tab-bar/index.wxml:13` | 更新 D17；并把取值改为字符串 `'page' / 'false'` 避免布尔渲染歧义 |

## 3. 已确认对齐（不重复举证）

**L1 令牌（逐值）**
- light 47 项 / dark 47 项 / 5 accent × 10 项 × 两主题，与 §1.2/§1.3 表格逐字一致；`dark accent-solid` 与 light 同色（blue `#2f6bff` 为唯一例外）规则正确；dark 不覆盖 `--nw-on-accent`（继承白）与基准一致；`accent-solid-hover`、`on-accent`、`accent-on-deep`、`success-soft`、`shadow-color-soft`、`danger-line` 均按"入表但不据此新增组件"处理。
- 字体栈顺序、`box-sizing` 复位、按钮/输入 `font: inherit` 等价处理、字重集合（含 650，无 500）一致。

**排版与几何（逐值）**
- 25/800/1.38/-0.6（详情 H1）、21/800/1.36/-0.4（Hero）、17/800/-0.3（分区）、15/700/1.46/-0.2（卡片）、16/1.92 justify + 18/2（正文大字号）、13/600/1.72（AI 摘要）、13/1.7（评论）、10/700、9px meta、tab 10/15。
- `58+safe`（tab）、`54+safe`（操作条）、`70+safe`（详情预留）、`10px 12px calc(safe+10px)`（设置保存条）、Hero 1.55/10 圆角（`padding-top:64.5%` 等价实现）、缩略图 104×78/r6、相关阅读 82×62/r5、头像 56/r7、31 圆、30 圆、设置 56/54 行高、图标盒 34/r9、开关 44×26/knob 20/translateX 18。
- 九档圆角、三档描边（`line` / `line-strong` / dashed `line-strong`）、5 个阴影中的 2 个在用（品牌 mark `0 5px 12px glow`、光点 `0 0 8px glow`、活动点 `0 0 0 3px glow-soft`），无自创阴影；禁用态 `.45/.55` 与基准并存策略一致。

**结构**
- 首页：顶栏 → 搜索（条件）→ 频道条 → 查询条（`query && !showRanking`）→ 四态/热榜 → Hero → 话题 chips → 分区标题 → 卡片 → 加载更多；状态块严格替换 Hero/话题/标题/列表四者，频道条与查询条保留。
- 详情：kicker → 标题 → 作者行 → AI 摘要 → 正文（含摘要兜底）→ 标签 → 反馈 → 评论 → 相关阅读；52px 玻璃头 + 4/8 padding + 返回/标题/分享/点赞/收藏；摘要兜底文案逐字一致。
- 我的：64+safe 头 → 资料行 104 → 双卡 58 → 四组/三组行 49 → 页脚；设置：56 头 → 搜索 → 分组 12 圆角 → 二级行 56 → 设置行 54 → 保存条。

**文案（逐字一致，抽样 60 条）**
- 评论提示「理性讨论，尊重事实」（**主代理关注点 ①：与基线 §3.15 及 H5 `apps/sdkwork-news-h5/packages/sdkwork-news-h5-comments/src/index.tsx:61` 完全一致，不是「·」**）。
- 热榜副行「全网热度聚合 · 每 5 分钟更新」、分区标题 `“{query}”的结果` / `{频道}频道` / 「最新动态」、查询条 `“{query}”的搜索结果`、「清除」、四态 4 组文案（首页/搜索/评论/热榜）、收藏/分享/反馈/评论动作失败文案、「更多新闻加载失败，请重试」、「有未保存的更改」「保存/放弃/正在保存…」「没有匹配的设置」。

**交互**
- 搜索开关/自动聚焦/关闭保留输入；频道、推荐、热榜互斥切换与标题重算；chip 直搜；收藏 `catchtap` 隔离 + 乐观态 + pending 旋转环 + 失败可见；热榜 1–3 名变色与空态；详情字号只改正文（头部 A+/A-、底部 Aa+字号）；反馈三态 + role 随成败；评论实时 `{len}/300`、发布头插不整页刷新、回复目标、点赞、仅本人删除、加载更多、错误 role=alert；设置 auto 即写 / manual 攒脏 + 保存条、详情↔列表分层返回。
- 主题：7 个页面根节点均绑定 `themeClass`/`accentClass`，`onShow` 重算，`wx.onThemeChange` 只注册一次并向所有已挂载目标广播；4 个 tab 页 `onShow` 同步 `selected`；tabBar `custom:true` + 4 项顺序/文案/图标对不变。

**主代理关注点 ②（tabBar 深色图标）**
- 链路成立：`tabs.ts` 新增 `darkIconPath`/`darkSelectedIconPath` → `custom-tab-bar/index.ts` 拼 `/assets/...` → `index.wxml:18` 用 `themeClass === 'nw-theme-dark'` 三元选暗色对；8 个暗色 PNG 全部存在且主色正确（未选中 `#7c7f88` = `--nw-faint` dark，选中 `#7fb1ff` = `--nw-accent` dark blue）。
- 测试仍覆盖成对声明：`tests/route-projection.test.mjs:31-40` 断言 8 个 `-dark` 路径并逐个 `existsSync`，16/16 通过。**缺口是只校验 tabs.ts 与文件，不校验 WXML 绑定**（见 P2-21），以及颜色不随 accent（P1-1）。

## 4. 平台风险与无法自动验证项

| # | 项 | 说明 | 建议 |
| --- | --- | --- | --- |
| R1 | `:active` 按压态 | 见 P1-4；微信"体验评分"要求用 `hover-class`，伪类在不同内核/机型行为不一致 | 改 `hover-class`，Android/iOS 双真机验收 |
| R2 | `backdrop-filter` | 玻璃头/操作条/tabBar 依赖；部分 Android WebView 不生效 | 底色 `surface-glass` alpha 0.94–0.96，退化后仍接近实色（已在实施报告 R2 登记），需真机确认 |
| R3 | `position: sticky` + `scroll-view` | 顶栏、频道条（`src/pages/feed/index.wxss:35-42` 内联 `top`）、详情头均为 sticky；部分内核在 `scroll-view` 或自定义导航下不吸附 | 如失效，频道条会随页面滚走；备选 `fixed` + 占位 |
| R4 | WXML 嵌套三元与布尔属性 | `custom-tab-bar/index.wxml:18` 的 `src` 为双层三元带括号；`aria-current` 三元返回布尔 `false` | 建议在 `setData` 预算 `imagePath`；`aria-current` 统一返回字符串 |
| R5 | `display:grid` / flex `gap` | 底部 tabBar、操作条、双卡、设置分组均用 grid；`gap` 依赖 iOS 14.5+（实施报告 R9 已登记） | 旧机型降级方案（margin 方案）未做，需明确支持矩阵 |
| R6 | 自定义组件样式隔离 | tabBar 依赖 `styleIsolation: apply-shared` 才能拿到 `app.wxss` 的 `box-sizing` 与 `page` 令牌；若隔离行为变化，`height:58px` + `padding` 会变 content-box（实际 61px+safe） | 在 `custom-tab-bar/index.wxss` 内本地补 `box-sizing: border-box`，不依赖全局 |
| R7 | 基础库版本 | `onThemeChange`/`theme`（2.11.0+，且需 darkmode）、`getAppBaseInfo`（2.20.1+）、`getWindowInfo`（2.20.1+）、`scroll-view enhanced`（2.12.0+）、`wx.setBackgroundColor`、`pageScrollTo({selector})` | 在 `project.config.json`/文档声明最低基础库版本，并对可选 API 保留现有 `?.` 兜底 |
| R8 | 原生输入组件 | `textarea`/`input`/`picker` 为原生层，圆角/背景/主题在部分版本不生效；评论输入框键盘遮挡未设 `adjust-position`/`cursor-spacing`（§6.1 L3④） | 真机验证圆角与键盘行为；补 `cursor-spacing` |
| R9 | 真机字体度量 | PingFang/系统字体行高差 ±1–2px 属 §6.1 L2 允许范围 | 截图并排比对时按 ±2px 判读 |
| R10 | 深色首帧 | `page` 默认 light，`onShow` 才解析存储，深色用户冷启动可能闪一帧浅色（实施报告 R1 已登记） | 彻底消除需在 `app.ts` `onLaunch` 前注入主题/初始渲染缓存；本期可接受但需在验收记录中登记 |
| R11 | 无法自动验证的项 | 本环境无微信开发者工具/真机：① 像素级视觉（字号度量、玻璃、光点）；② iOS 安全区实际数值与胶囊避让（`readCapsuleRightInset` 取 `windowWidth - rect.left + 8` 未在真机校验）；③ 系统深色切换（P0-1 修复前行为不可测）；④ 原生 `picker` 深色外观；⑤ 我的页 `pageScrollTo({selector})` 锚点定位 | 交付前用真机 + 开发者工具"深色/浅色"双跑，按本报告 P0/P1 逐条复验 |

**基准内部歧义（不计缺陷，需仲裁）**：§3.13 组件表把「相关阅读」排在「反馈块」之后、「评论」之前，而 §6.1 L2① 要求顺序为「反馈 → 评论 → 相关阅读」。本端按 L2① 实现（评论在前）。建议在基线中统一，避免两端继续分叉。
