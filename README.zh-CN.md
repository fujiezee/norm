<p align="center">
  <img src="docs/assets/norm.svg" alt="Norm" width="150" />
</p>

# Norm

**Norm** 把 AI 编程助手变成能**满意交付**的**数字员工**：你用自然语言说意图，它先把需求规范成可检查的 Brief（目标 / 边界 / 验收），再按范围实现，对照验收通过才算完成。

主打的是 **规范 → 满意交付**——不是让人学会 Spec 阶段、slash 命令，或一整套专业交付流程。

你**不必懂**那些流程。装一次之后，在 **Cursor** 或 **Claude Code** 里用平常话交代即可；流程由数字员工自己跑。

`init` / `update` 还会给其它编辑器写可选适配（见 [`ADOPT.md`](ADOPT.md)）。

## 我们有什么

装好之后，你主要用到的是这些能力：

### 在编辑器里：数字员工帮你干活

- **你平常怎么说，就怎么交代。** 不用记 slash 命令、不用自己点「写 Spec / 拆任务」。
- **先谈清楚再动手。** 它会把你的想法整理成：要做什么、不做什么、怎样算做完。
- **做完才算完。** 对照验收通过才会说「交付好了」；半成品不会假装完成。
- **先评审再交付。** 按 Ponytail 方式写代码（最小的完整改动），验收前对自己的改动跑一次 Ponytail 评审；想跳过的话，`norm check` 不会放行；在 Claude Code 里收尾钩子还会把它拦回去。
- **先写下会被怎么攻击。** 动手前，Brief 里列出这个改动可能受到的攻击，以及各自的防御和测试，你可以直接检查考虑了哪些。
- **可选 PR 模式。** 打开 `.norm/memory/pr.json` 后，每个任务都走 GitHub PR：CI 失败退回给数字员工修，全绿后自动合并。
- **支持 Cursor 与 Claude Code。** 装一次后直接在里面说话，不必学专业交付流程。（其它编辑器可选适配见 [`ADOPT.md`](ADOPT.md)。）

### 交付前的几道闸门

任务标成「已交付」后，要依次过下面几道闸门才算数。`norm check` / `norm job` 和 `norm init` 合并进 `.claude/settings.json`、`.cursor/hooks.json` 的收尾钩子都会把关，所以只要 Claude Code 或 Cursor 按 Norm 规则干活，闸门就生效。

1. **安全检查。** 本次新增的行里不能有提交进去的密钥或高风险代码（`node .norm/hooks/security-gate.mjs`；查整个仓库用 `norm security --all`）。确认安全的行可以加 `security-scan: allow <理由>` 保留，每一处都会列出来给人确认。只有提交在集成分支上的改动才能关掉这道闸门。
2. **测试。** `.norm/memory/verify.json` 里的命令要在当前提交上跑通。`norm check` 或 `node .norm/hooks/verify-gate.mjs` 会去跑并记下结果，收尾钩子只读结果；`norm check` 每次都重新跑，不信任记下的结果。以集成分支上已提交的命令为准，任务分支改不弱。纯文档仓库要显式写 `{ "waiver": "docs-only" }`。
3. **安全漏洞（任务里有才查）。** 把渗透测试或扫描报告交给数字员工，它会把每个漏洞连同各自的测试写进 Brief 的 `findings.json`。Norm 会实际跑这个测试：修复前的代码上必须失败，修复后必须通过。判断为误报的要写明理由，并列出来给人确认。
4. **代码评审。** 数字员工按 Ponytail 方式写代码（最小的完整改动）。验收前对本次改动跑 `ponytail-review`，结果存为 Brief 里的 `review.md`。只有针对当前代码的 `Verdict: Ship.` 才放行；Must fix 退回成任务，最多 2 轮。`norm init` 会为 Claude Code、Cursor、Codex 装好 Ponytail skill。Norm 在上游原文后面加了几项检查：删掉或改弱测试、留占位代码、写永远不会失败的测试、改验收条件迁就已做的东西、新加安全放行注释或改 `verify.json`，都算 Must fix；逐条核对 Brief 的验收标准；再从边界情况过一遍。
5. **PR 模式（可选开启）。** 把 `.norm/memory/pr.json` 设为 `{ "enabled": true, "base": "develop" }` 后，任务不再本地合并，而是走 GitHub PR：push → `gh pr create` → CI → 失败和 Request changes 退回给数字员工改（CI 最多 3 轮）→ 全绿后自动合并。PR 合并了才算「已交付」。需要先登录 `gh`。打开这个开关，就等于授权 push 本次任务的分支并合并它的 PR。

界面设计（可选）：任务会改界面外观或交互时，数字员工会用开源的 [`ui-ux-pro-max`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) skill（装了才用）。它先读 `design-system/<项目>/MASTER.md`；新页面、新产品还没有设计规范时，先把生成的规范给你看，你确认了才保存。评审前按它的清单检查无障碍、触控交互和性能，结果写进 `review.md`，这一步不拦验收。Norm 不自带它，每台机器装一次（需要 Python 3），在 Claude Code 里：`/plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill`，再 `/plugin install ui-ux-pro-max@ui-ux-pro-max-skill`。前端仓库没装时，`norm check --workplace` 会提醒。

部署静态站：[`docs/agent/deploy-github.md`](docs/agent/deploy-github.md)（GitHub Pages，`gh` + Actions）。

### 仓库规矩（给协作和数字员工用）

- **分支分清楚：** `main` 上线、`develop` 日常、功能/修 bug 用短分支，做完合回 `develop`。
- **隔离改动：** 每次任务在独立 worktree 里做，做完合并、清理，本地服务交回主目录。

下面「安装 / 更新」是怎么用；上面这一节是**能干什么**。

## 安装

```bash
npx @fujiezee/norm init --here
```

`init` 安装方法骨架（`memory`、`templates`、`extensions`、`integrations`、`scripts`、`workflows`），并创建空的 `.norm/specs/`，供当前项目自己的任务使用。Norm 仓库里的 Brief 历史留在 Norm 仓库。

## 更新

**全局 CLI**（已 `npm i -g @fujiezee/norm` 时）：

```bash
npm i -g @fujiezee/norm@latest   # 任意旧版都可用（含没有 self-update 的版本）
norm self-update            # CLI ≥ 0.13 后与上一行等价
```

有新版本时 CLI 会提示一行（缓存约 24 小时；`NORM_NO_UPDATE_CHECK=1` 可关闭）。

**业务仓适配文件**（`init` 之后）：

```bash
npx @fujiezee/norm update
```

若你改过本地 constitution / baseline / `handoff.json` 命令，看一眼 `git diff` 即可。

## 必须有的分支

| 分支 | 作用 |
|---|---|
| `main` | 生产 / 正式上线 |
| `develop` | 日常集成、联调 |
| `feat/<name>` | 功能 → 合进 `develop` |
| `fix/<name>` | 缺陷 → 合进 `develop`（紧急从 `main` 出，再回补 `develop`） |

不同问题怎么上线：[`docs/agent/branching-and-release.md`](docs/agent/branching-and-release.md)

合并后：`norm handoff [--run]` 在 `develop` 上重启本地服务（命令写在 `.norm/handoff.json`）。

## 约定

### 文档语言

- 英文文档不得出现中文
- 中文文档可以夹英文术语（如 `gh`、Actions、worktree）

### 目录不要同名套娃

Worktree 是整仓副本，Brief 在仓库内的 `.norm/specs/`：

```text
正确: .worktree/feat-login/.norm/specs/002-login/spec.md
错误: .worktree/002-login/.norm/specs/002-login/spec.md   ← worktree 名不要用 specs 目录名
```

英文源：[`README.md`](README.md) · 采纳细节：[`ADOPT.md`](ADOPT.md)
