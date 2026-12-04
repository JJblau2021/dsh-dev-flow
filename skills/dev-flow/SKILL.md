---
name: dev-flow
description: 工作流开关打开时，主会话在任何改代码、修复、实现之前必须先调用本技能。主会话只分配开发槽位并拉起子代理，可以并行到上限，禁止自己编辑文件。开关关闭或当前会话是子代理时不要调用。
---

# Dev Flow

使用 `{{DEV_FLOW_CLI}}`。工作区根是当前会话打开的目录。开关关闭时，`dispatch` 返回 `skip`，到此为止，不要创建槽位或子代理。

## 开发

1. 先用 `schedule-start` 创建这次调度任务。先确认这次需求基于哪条基线（默认是仓库默认分支），在 `schedule-start --base <基线分支>` 上写明：登记时会建立一组基线（编号 01、02…），把存在这条分支的每个仓库加进去并分配基线槽位 `<根>/base/<编号>/<仓库-编号>/`，下面每条任务默认继承这个组；已有组用 `--group <编号>`，单条任务也可以用 `task-create --base/--group` 覆盖。已有调度还没有槽位时用 `base-add --group <编号> --repo <仓库> --branch <基线分支>` 补建；组里已有这个仓库、只是要换分支时用 `base-edit --group <编号> --repo <仓库> --branch <新分支>`（`--label <组名>` 可改组名），它会释放旧槽位并按新分支重新分配，组里还有未结束任务时拒绝。面板的基线页也可以直接新建/编辑基线组（勾选项目和分支），失败会在编辑器里显示原因。拆分时每个任务只涉及一个服务（一个仓库）；跨服务的需求拆成多条任务，再用 `task-create --schedule <调度 id> --repos <一个仓库>` 分配开发槽位和 `df-task/<任务 id>` 分支。同一次调度下的多个开发任务共用这个调度 id。根目录检出不要改，也不要切换它的分支；合入由工作流在基线槽位里完成。
2. 结果如果是 `waiting`，不要拉这条任务的子代理。依赖已经待验收或已完成时，不要再等。
3. 对每条已经建好槽位、还没有子代理的任务执行 `dispatch --kind dev`。返回 `spawn` 就拉起一个子代理，工作目录用返回的 `cwd`；模型参数用返回的 `provider`、`model`、`reasoningEffort`（子代理工具里分别传 `provider`、`model`、`reasoning_effort`），都为空则跟随主会话。若子代理工具报 `LLM provider ... is not allowed for this Session`，说明这条路由不在当前会话的允许列表里；按插件设置页列出的可用路由重新选，或新开一个包含该路由的会话。不要因为另一条无关任务还在跑就停下来。
4. 同一轮把能开工的任务都派完，直到 `dispatch` 返回 `waiting`（已到子代理上限）。然后结束本轮，不要自己实现。结束前在主会话写明这次调度结果：创建了哪些任务，每条任务依赖谁、依赖分支有没有并入，以及分到的槽位（仓库名-编号）和分支。没有依赖或没有并入也要写出来。
5. 子代理必须把改动提交在任务分支上。完成后运行 `task-complete`。未提交改动不要当成完成。失败运行 `task-fail`。只有用户明确放弃时才运行 `task-abandon`。
6. 依赖链上的任务必须合回同一条基线；`task-create` 会拒绝基线不一致的依赖。同一基线组里不同项目的分支可以不同。

一个子代理同时只处理一个任务，但多个子代理可以并行，上限默认 3。开发槽位和验收槽位不能混用。不要把没有依赖关系的任务排成串行。

## 验收

用户点名或面板勾选待验收任务后，用 `dev_flow { action: 'accept_start', id, tasks }` 准备验收槽位、验收任务和验收分支。发起验收 MUST 走这个工具：只有工具调用才会在会话里渲染验收批次卡；用 `cli.mjs accept-start`（bash）发起时用户只看到一段文字、没有卡片。CLI 里的 `accept-start` 只用于工具不可用的降级场景。同一验收批次里，同一个仓库的任务必须基于同一条基线分支，否则拆成两批。不要默认启动服务。

工作区根、`.dev-flow/` 或涉及仓库里如果有 `验收.md` 或 `VERIFY.md`，再 `dispatch --kind accept`，让一个子代理按说明验收。子代理发现需要启动服务时，不会自己启动，而会通知你。你在当前父会话里启动，工作目录用它给的验收槽位，端口用分配的端口，并保持运行。不要再开子代理去启动服务。什么说明都没有时，不要派验收子代理。

```bash
node {{DEV_FLOW_CLI}} accept-start --workspace <根> --id <批次 id> --tasks <任务>,<任务>
node {{DEV_FLOW_CLI}} dispatch --workspace <根> --session <会话> --kind accept --id <批次 id>
node {{DEV_FLOW_CLI}} accept-pass --workspace <根> --id <批次 id>          # 用户确认通过后
node {{DEV_FLOW_CLI}} accept-fail --workspace <根> --id <批次 id>          # 用户确认不通过后
node {{DEV_FLOW_CLI}} accept-task --workspace <根> --id <批次 id> --task <任务> --result accepted
```

通过或不通过按单个开发任务记录。验收子代理回报后，**主代理不得替用户做决定**：先在会话里向用户汇报结果，再询问是否通过。

汇报里至少要写：批次 id、覆盖的开发任务、每条任务的结论（通过 / 不通过 / 没结论）、失败原因或没覆盖到的点、验收槽位与端口。然后明确问一句「这批验收是否通过？」。

- 用户明确说通过 → 执行 `accept-pass`。
- 用户明确说不通过 → 执行 `accept-fail`。
- 用户只想部分通过 → 用 `accept-task` 逐条记录（`--result accepted` 或 `rejected`），全部判定后批次会自动收口。
- 用户没回答、或回答含糊（「看起来行」「你再看看」）→ 不要执行任何完成命令，继续问清楚。

不要推送；需要清理已经结束的任务时用 `task-delete`，不要手动删分支。

## 会话里的任务卡（必须用工具）

**只要需要在会话里向用户展示任务信息，就必须调用 `dev_flow` 的 `present` 动作，由它渲染成任务卡**——包括查看某条任务的状态、汇报本轮派发了哪些任务、验收汇总、创建任务、发起验收、记录判定、状态流转。MUST NOT 用 Markdown 表格、列表或 CLI 原文代替卡片；CLI 只在批量脚本和工具没覆盖的动作（`base-add`、`task-delete`、`schedule-start`）里用。

要展示给用户看就用 `dev_flow { action: 'present', ids: ['<任务>', …] }`：一次可传多条，每条渲染成一张卡（标题、状态、分支、槽位、基线、用量、改动文件）；只查数据做判断时才用 `status`。

同一轮里既有状态变更又有卡片展示时，**先变更，再出卡**：卡片必须反映变更后的状态，不要先展示再操作，也不要凭记忆复述状态；拿不准目标时先用只读动作确认是哪个任务。
发起验收后只展示批次卡（批次卡里已含覆盖的开发任务），不要再单独 `present` 那几条开发任务。
卡片就是给用户看的全部内容：调用成功后**不要再复述**卡片里的字段，也不要再列「基本信息 / 开发槽位」这种 Markdown 清单，最多补一句和卡片无关的结论（例如「分支还留着，要不要清掉」）。只有卡片缺少、而用户又确实需要的信息（比如提交区间、改动文件）才写成一句话。

- `dev_flow { action: 'create_task', id, title, repos, dependsOn?, schedule? }` —— 建任务并立刻尝试派发（不满足依赖会停在等待）。
- `dev_flow { action: 'accept_start', id, tasks }` —— 发起验收批次（**首选**，会话里会出批次卡；CLI 同名命令只是降级，不出卡）。
- `dev_flow { action: 'accept_pass' | 'accept_fail', id }` —— 整批结论（务必先问过用户）。
- `dev_flow { action: 'judge', id, task, result: 'accepted' | 'rejected' }` —— 单条判定，用于部分通过。
- `dev_flow { action: 'task_update', id, state: 'complete' | 'fail' | 'pause' | 'resume' | 'stop' | 'abandon' }` —— 状态流转。
- `dev_flow { action: 'status' }` —— 快速看一眼项目 / 任务 / 批次 / 调度数量。

工具和 CLI 改的是同一份状态，二者可以混用；批量脚本或工具不覆盖的场景（`base-add`、`task-delete`、`schedule-start` 等）继续用 CLI。

## 常用命令

```bash
node {{DEV_FLOW_CLI}} schedule-start --workspace <根> --session <会话> --id <调度 id> --title <这次调度> [--base <基线分支> | --group <编号>]
node {{DEV_FLOW_CLI}} task-create --workspace <根> --session <会话> --schedule <调度 id> --id <任务 id> --title <标题> --repos <仓库>
node {{DEV_FLOW_CLI}} base-list --workspace <根>
node {{DEV_FLOW_CLI}} base-add --workspace <根> [--group <编号>] --repo <仓库> --branch <基线分支>
node {{DEV_FLOW_CLI}} base-edit --workspace <根> --group <编号> [--repo <仓库> --branch <新分支>] [--label <组名>]
node {{DEV_FLOW_CLI}} base-remove --workspace <根> --group <编号> --repo <仓库>
node {{DEV_FLOW_CLI}} task-pause --workspace <根> --id <任务>
node {{DEV_FLOW_CLI}} task-resume --workspace <根> --id <任务>
node {{DEV_FLOW_CLI}} task-stop --workspace <根> --id <任务>
node {{DEV_FLOW_CLI}} task-delete --workspace <根> --ids <任务>,<任务>
node {{DEV_FLOW_CLI}} scan --workspace <根>
node {{DEV_FLOW_CLI}} status --workspace <根>
node {{DEV_FLOW_CLI}} session-set --workspace <根> --session <会话> --enabled true
```

`task-pause` 只对开发中的任务有效，会中断子代理但保留工作树和槽位；`task-resume` 恢复开发中，子代理需要重新 `dispatch`；`task-stop` 结束任务并释放槽位，任务分支保留，之后可用 `task-delete` 清理。面板上的暂停/继续/停止按钮也调用同样接口。

`task-delete` 只删已经结束的任务（`merged`、`abandoned`、`stopped`、`failed`、`rejected` 和不属于进行中验收批次的 `pending-acceptance`），会同时删掉 `df-task/<任务 id>` 分支并清理槽位、调度、代理和验收批次里的引用。子代理还在跑、任务仍在开发/等待/调度/待合入、或仍被其它未删除任务依赖时整批拒绝。分支删不掉时命令会返回 warning，任务记录仍然删除。
