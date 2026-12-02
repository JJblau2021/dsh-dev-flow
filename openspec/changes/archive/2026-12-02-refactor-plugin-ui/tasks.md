## 1. 前置验证

- [x] 1.1 确认运行版 primitives 的 `Button/Switch/SegmentedControl/Pill/Tag/StateDot/Menu/MenuSurface/PathLabel/Tooltip/HoverCard` 与 icons 可用（`src/client/ui.tsx` 的 `UiKit` 按需声明，缺失时退化）
- [x] 1.2 确认 `sidebar.right.pane.tab` body 是无 padding 的满幅容器，面板自己铺 `bg-base`
- [ ] 1.3 `conversation.session.header.utilities` 槽位未落地：会话开关仍挂在 `conversation.input.overlay`（见 10.1）

## 2. 数据与派生

- [x] 2.1 快照读取与归一化：`snapshot.ts` 的 `normalizeSnapshot`，面板层 `Panel.tsx` 做模块级缓存 `lastSnapshot`
- [x] 2.2 派生逻辑集中在 `panel/status.ts`（tone/状态词/开放任务排序）与 `panel/cards.tsx`（用量、槽位、相对时间）
- [x] 2.3 面板布局持久化与跨组件聚焦：`panel/store.ts`、`focus-store.ts`
- [x] 2.4 文案分组：`locale.ts` 新增五页、动作、空态、时间键（中英）

## 3. 骨架组件

- [x] 3.1 `Item`（38px：20 图标 + 13/400 名称 + 等宽后缀 + 自定义区域），hover 填充、无分隔线
- [x] 3.2 `Status`（灯 + 状态词）、`Pairs`（状态名 + 计数成对）、`Lamp`（六种语气，运行中/验收中呼吸）
- [x] 3.3 `Disclosure`（20×20 热区、hover 底色、`aria-expanded`）
- [x] 3.4 `SplitGroup`（标题行 30px + 发丝边界 + 独立滚动 + 折叠/拖高/换序/持久化）
- [x] 3.5 `Empty`（图标 + 一句提示，居中）
- [x] 3.6 `IconAction`（26px 图标键 + `Tooltip`，可禁用、可换语气）
- [x] 3.7 `useHoverCard`（600ms、宽 280、左侧定位、宽限与互斥）
- [x] 3.8 图标：Lucide 原图（`file-code`/`search-code`/`list-checks`/`folder-code`/`bot`/`refresh-cw`/`chevron-right` 等）

## 4. 概览页

- [x] 4.1 六格指标（项目/子代理/活跃任务/活跃槽位/待验收/基线改动）
- [x] 4.2 活跃任务子面板（状态灯 + 时间 + 状态，点行看详情）
- [x] 4.3 项目子面板（仓库图标 + 分支/脏标记 + 右端状态计数成对，失败红）
- [x] 4.4 空态、未初始化、非根会话三种前置提示

## 5. 任务页

- [x] 5.1 四块子面板：调度 / 开发 / 验收 / 详情
- [x] 5.2 调度块：头部「并发 n/m」，每条派发记录一行（组号 + 组名 + 目标槽位 + 调度中/已调度）
- [x] 5.3 开发块：图标 + 标题 + 分支后缀 + 状态；悬停出操作（发起验收 / 删除），开发中删除禁用并说明原因
- [x] 5.4 行尾操作只在 hover 或键盘聚焦时出现，点选后移开不再常显
- [x] 5.5 验收块：批次行 + 进度（详情内展示进度条与逐条判定）
- [x] 5.6 批量：开发/验收/调度三块各自选择模式，按钮在标题功能区，折叠后隐藏，点按钮不折叠
- [x] 5.7 详情块常驻第四块：标题 + 状态 + 键值两列 + 改动文件（`+N −M`，点击开 diff、悬停预览）+ 子任务
- [x] 5.8 验收判定：单条任务 ⊗/✓；批次每条可判定，头部「删除 / 全部不通过 / 全部通过」
- [x] 5.9 详情数据按 id 从最新快照取，判定后状态立即同步

## 6. 槽位页

- [x] 6.1 每仓库一块子面板：仓库图标 + 分支/脏 + 摘要（空闲/未建立）
- [x] 6.2 开发槽位行：编号 + 任务名 + 分支后缀 + 状态
- [x] 6.3 每个仓库最多两个验收槽位（`01`/`02`），行内写编号与端口，未建立单独一行
- [x] 6.4 后端：state v4 迁移、按编号领取/释放、并发占满返回 busy

## 7. 基线页

- [x] 7.1 每组一块：编号 + 组名 + 项目数 + 编辑键；成员行写分支与合并位置
- [x] 7.2 合并位置用状态词（根目录检出/基线槽位/被占用/槽位缺失），异常红
- [x] 7.3 编辑子面板：名称、项目勾选、每项目基线分支选择、原位错误、保存禁用态
- [x] 7.4 空状态与新建入口

## 8. 代理页

- [x] 8.1 主会话子面板：只做调度、不计入活跃计数
- [x] 8.2 子代理子面板：代理名 + 类型 + 当前任务 + 槽位 + 用量
- [x] 8.3 空闲代理保留上一任务，同一代理只一行
- [x] 8.4 顶部三项：运行中 / 验收中 / 空闲

## 9. Diff 页（不改）

- [x] 9.1 保留 `diff-tab.tsx`、`vendor/FileDiff*` 与 `sheet.ts` 的 `df-review*`，外观行为不变
- [x] 9.2 任务详情的改动文件行与卡片文件行都能打开 diff 并定位到该文件

## 10. 会话开关

- [x] 10.1 关闭开关后：创建任务、派发、发起验收一律拒绝并说明原因（`ceb2876`）
- [x] 10.2 开关按会话持久化（`.dev-flow/state.json`），不继承
- [ ] 10.3 迁移到 `conversation.session.header.utilities`（现仍为 `conversation.input.overlay`）
- [x] 10.4 关闭后不中断运行中的子代理

## 11. 设置页（不改）

- [x] 11.1 `SettingsForm` 原样保留（仍在 `pages.tsx`）
- [x] 11.2 配置区渲染与保存行为未变

## 12. 会话任务卡（新增能力，见 `conversation-task-card`）

- [x] 12.1 `dev_flow` 工具 + `tool.call.toolview` 卡片（标题/状态灯/两列键值/子任务/改动文件）
- [x] 12.2 结果解析兼容 `block.content`，`meta` 通过输出 schema 声明
- [x] 12.3 子任务行：悬停出详情气泡、点击跳面板并聚焦
- [x] 12.4 标题可点跳面板；文件行悬停 diff 预览、点击开 diff
- [x] 12.5 系统提示与技能要求：展示任务信息必须调 `dev_flow`，不得用 Markdown 复述
- [ ] 12.6 正文末尾卡片（`conversation.chat.turnTail`）已实现后撤回：槽位拿不到会话归属，避免串会话，暂不挂回

## 13. 反馈

- [x] 13.1 右上角 toast：多条独立计时、同一条只延长、最多三条
- [x] 13.2 操作被拒/失败走 toast，MUST NOT 在标题行留常驻说明
- [x] 13.3 局部错误原位展示与重试（详情、编辑表单）

## 14. 清理与验收

- [x] 14.1 `npm run build` 与 `node --test test/*.test.mjs` 全绿（77 项），`client.js` 随提交更新
- [ ] 14.2 `pages.tsx` 里仍有 `df-*` 样式引用（`Panel` 已迁到 `panel/`，旧实现待删）
- [ ] 14.3 `ui.tsx` 仍是 `loadUi()` + `UiKit` 可选注入，未改为静态 import
- [ ] 14.4 重拍 `docs/images/panel-*.png` 并更新 README
- [ ] 14.5 同步 `功能清单.md` 12.3 的差异（任务页改为四块子面板）
