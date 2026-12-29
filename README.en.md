# dsh-task-card

> **Status: 0.1.0, the first release.** The skill is ready to use (copy it by hand or run the installer).
> The optional DSH board installs with `dsh plugin add dsh-task-card`, or can be built from source.

A **text-first task-card framework** for coding agents.

- **One task = one Markdown card in git.** No database, no proprietary store; any CLI/agent can read
  and write it.
- **Two independent layers.** An agent-agnostic skill defines the format, lifecycle gates and
  recovery rules; an optional [DeepSeek Harness (DSH)](https://github.com/deepseek-ai/deepseek-harness)
  plugin renders cards as a board. **The skill works on its own**; the board is only a projection.
- **Composes with other skills.** The task card is the entry point; existing process skills keep
  doing their job, and task state still lives in exactly one place.
- **Workflows are external.** The core task model knows no specific workflow; a sidecar `flow.yaml`
  can bind a card to a project-defined workflow.
- **Colors follow the DSH theme.** The plugin uses DSH theme tokens only.
- **Chinese-first project.** Documentation and commit messages are mainly in Chinese; this file is
  the English summary. See [README.md](README.md) for the full guide (Chinese).

![Task-card board (demo data): overview](docs/assets/board-overview.jpg)

## What it solves

Long-running tasks rarely fit in one session: they span days, survive closed windows, machine
switches, context compaction, and even a different agent taking over. Chat history is not reliable
storage — it disappears when the session ends, turns into a summary after compaction, and is not
shared between agents.

The task card takes a deliberately plain approach: **write task state into Markdown files in git**.
While the session is open the card is the workbench; once it closes, the card is the only archive.

A concrete example — a data migration done on and off over three weeks:

1. The first session opens a card; the goal and numbered acceptance criteria go into
   `tasks/migrate-db/task.md`.
2. On day three, on another machine, a new session reads the card and knows where things stand and
   what comes next — no need to re-explain the background.
3. When you ask for progress, the ledger `TASKS.md` answers, not the chat log.
4. By the eighth session the context has been compacted several times, but "next step + verified
   facts + resume pointer" in the card are still intact.
5. Closing the card means checking every acceptance criterion against evidence, not trusting an
   agent's "done".

No task database is involved — just a few Markdown files that survive agent, editor and machine
switches.

| Without task cards | What the card does |
|---|---|
| After the session ends, the agent forgets where it stopped | State lives in the card: goal, acceptance criteria, next step, verified facts, breakpoint. A new session reads the card first |
| Compaction drops details; long contexts make the model drift | Recovery is bounded: read only the required section (≤100 lines); `context` prints a ready-to-read recovery pack instead of replaying history |
| The task slowly drifts away from what was asked | The goal and numbered acceptance criteria `A*` are fixed when the card opens; re-checked before decisions and before closing |
| The agent says "done" without evidence | The close gate checks each acceptance criterion against evidence (tests, command exit codes, artifacts, user sign-off); the word "done" is not evidence |
| Multiple subagents/skills keep their own state and overwrite each other | Single writer: only the owning session writes the card; subagents and skills return receipts that the owner verifies |
| Too many tasks to know what to do next | Ledger + dependency fields + archive; candidates are suggested from dependencies, not scheduled for you |
| Six months later nobody remembers why a decision was made | Decisions are append-only and the execution log is kept; `git diff` is the task's history |

### Relation to plan with files

The starting point is the [planning-with-files](https://github.com/OthmanAdi/planning-with-files)
idea: **write the plan into a file** so Markdown, not the model's memory, carries the work across
context loss, compaction and long-session drift. That core is preserved: plain text, in git, no
database, readable and writable by any agent.

On top of it, the task card adds three things:

1. **From "plan" to "task"**: a card has an id, goal, numbered acceptance criteria `A*`, status, a
   step state machine (`S*`, multi-level), a breakpoint and a resume pointer. "Done" has a test,
   unlike a free-form plan document.
2. **From "one file" to "a ledger"**: ledger + archive + dependencies + derivation, so multiple
   tasks and multiple sessions compose.
3. **From "written by hand" to "composable"**: open/checkpoint/close gates, a single writer,
   delegation briefs and receipts, and an integration protocol for third-party skills (next section).

In one line: plan with files answers "where does the plan live"; the task card answers "how does a
task start, resume, finish, and run alongside other skills".

## Quick start

### 1. Install the skill only (the plugin is fully optional)

The skill is a set of Markdown rules plus one dependency-free script. Drop it into the skill root
your agent scans — no build step, no DSH, no board required.

**Option A: copy it by hand (most direct when you only want the skill)**

The source is `packages/skill/skills/task-card/` in this repository. Copy the **whole directory**
into the target root, keeping the folder name `task-card` (it must match the name declared by the
skill):

| Agent | Project-level (follows the repo) | User-level (all projects) |
|---|---|---|
| DSH / OpenCode | `<project>/.agents/skills/task-card/` | `~/.agents/skills/task-card/` |
| Claude Code | `<project>/.claude/skills/task-card/` | `~/.claude/skills/task-card/` |
| Codex | `<project>/.codex/skills/task-card/` | `~/.codex/skills/task-card/` |

On Windows, `~` is your home directory (`$HOME` in PowerShell). Project-level DSH/OpenCode example (run it in the target
project root):

```powershell
# change this to the real path of your clone
$src = "E:\path\to\dsh-task-card\packages\skill\skills\task-card"
$dst = ".agents\skills\task-card"          # user-level: "$HOME\.agents\skills\task-card"

New-Item -ItemType Directory -Force -Path $dst | Out-Null
Copy-Item "$src\*" $dst -Recurse -Force

# Also copy the script the skill calls
New-Item -ItemType Directory -Force -Path "$dst\bin" | Out-Null
Copy-Item "E:\path\to\dsh-task-card\packages\skill\bin\instantiate-skeleton.mjs" "$dst\bin\" -Force
```

Verify (for user-level installs replace `.agents` with `$HOME\.agents`):

```powershell
Test-Path ".agents\skills\task-card\SKILL.md", ".agents\skills\task-card\bin\instantiate-skeleton.mjs"   # both True
```

When upgrading, delete the old `task-card` directory and copy again so no stale files survive. On
macOS / Linux, copy the same two directories with `cp -r` into the same target paths.

> **Why copy `bin` as well**: the recovery, validation and integration flows in `SKILL.md` call
> `bin/instantiate-skeleton.mjs` (`check` / `context` / `map`). Copying only the rule documents
> works for reading, but those commands will be unavailable.

**Option B: use the installer**

```powershell
node packages/skill/bin/install-skill.mjs --target agents --project .   # project-level
node packages/skill/bin/install-skill.mjs --target agents               # user-level
```

`--target` accepts `agents` (DSH / OpenCode), `claude`, `codex`, `all`; add `--force` to overwrite
an existing copy. The installer also copies `bin`; in `--project` mode it additionally places the
optional integration patch at `.agents/integrations/task-card.md`.

> **Board users do not need this step**: the DSH board bundles and registers the same `task-card`
> skill. Pick one of the two install paths; a project-local copy wins over the bundled one.

### 2. Open your first card

Just tell the agent:

> 开任务 给登录页加表单校验

It applies the open-card gate and creates the card plus the ledger:

```
tasks/
├── TASKS.md                 # ledger (visibility copy)
├── TASKFINISH.md            # archive (appended on close)
└── login-page/
    └── task.md              # the task card (single source of truth)
```

Common phrases (see `SKILL.md` for the full action table):

| You say | The agent |
|---|---|
| 开任务 X | evaluates every skill for each step first, reports back in a fixed seven-part format (what the work is, who owns each step, the step list, what you must decide); after your sign-off applies the open gate, creates the card, registers it in the ledger (no focus change by default) |
| 加步骤 / 改步骤 / 评估任务 X | same evaluate-then-report-then-sign-off before anything is written; completed steps are left alone |
| 继续任务 X | recovers context; reconciles before doing work |
| 检查点 / 存一下 | refreshes next step and verified facts, appends decisions and the execution log |
| 关单 | checks every acceptance item against evidence; after your sign-off marks it `done` and archives it |
| 现在有什么任务 / 下一步做什么 | scans the ledger and suggests candidates by dependency (does not schedule for you) |
| 派给子代理 | writes a brief, collects a receipt, verifies it independently, then records it |

### 3. Install the DSH board (optional)

**Option A: install directly (recommended)**

```powershell
dsh plugin --profile <profile> add dsh-task-card
```

The package ships the built output, so there is nothing to install or build.

**Option B: build from source** (to change the code, or to use a change that is not released yet)

```powershell
# Prerequisites: Node.js ≥ 22.19, pnpm, DSH installed
git clone https://github.com/CodeEx222/dsh-task-card.git
cd dsh-task-card
pnpm install
pnpm build                                             # produces packages/dsh-plugin/lib/
dsh plugin --profile <profile> add ./packages/dsh-plugin
```

Build from the repository root: the build script reads the skill source under `packages/skill/`,
so `packages/dsh-plugin` cannot be copied out on its own.

With either option, restart DSH and open "任务卡" from the right sidebar "+" (right sidebar only;
no left-rail icon). The board is a **read-only projection**:

- three card styles, status/nature filters, pagination; the focus task comes first; clicking a card
  id copies the card name, clicking the title/goal area opens details;
- details default to the structured view (goal / acceptance / steps / next step); the raw `task.md`
  (execution log collapsed) is a second tab, read only when opened;
- progress ring, hover flow map (branches/loops/retries, scrolled to the current step on open), task file
  tree (files open in the DSH side-panel preview, or in the system default app), copy relative/absolute path;
  switching to a preview and back to the "任务卡" tab keeps the board where it was;
- continue (draft), run, new task actions from the card;
- read-only warning when a card and the ledger disagree — the plugin never edits task files;
- **⚙ settings** in the toolbar: change data directory / ledger name / archive name; saved to the
  project's `task-card.config.yml`;
- **ⓘ "data source and version"**: effective project root, the source of each key, plugin version.

Files are good for agents to read and write, not for humans to scan. That is the layer the board
adds:

- see the distribution and stuck points of all tasks at a glance instead of opening each Markdown;
- see stage progress, branches and retries of long tasks drawn directly;
- get warned on the spot when a card and the ledger disagree;
- it only reads files — no second copy of the data and nothing to sync.

The detail page defaults to the structured view, so acceptance criteria, steps and the flow map are
visible in one place:

![Task card detail (demo data): structured view and step map](docs/assets/card-detail.jpg)

Hover or click the progress ring to pop open that card's flow map (branches, loops, retries, skips):

![Flow popover (demo data): branches, loops and retries](docs/assets/flow-popover.jpg)

## Optional: documents a task must read first

Background often lives in documents that are already in the repository. Declare them in the card front-matter
and recovery reads them for you:

```yaml
docs:
  - docs/design/design-v3.md
  - plan/ROADMAP.md
```

- Paths are relative to the repository root and may live outside `tasksDir`; only `.md` files are accepted.
- A new session reads them in the `recovery.md` §1.1 order and writes them into the resume pointer; `context`
  lists them in the recovery pack.
- Broken references (missing file, path escaping the repository, duplicates, pointing at a state source) only
  warn in `check`.
- The board shows them as "required documents" on the detail page; clicking one opens a preview in the DSH
  right sidebar.
- Recommended layout (not enforced): one task → `docs/` inside that task directory; a task group → the group
  parent's `docs/`; shared across groups → `<tasksDir>/docs/`.

## Working with other skills

task-card does not try to do everything: it owns task identity, state and acceptance; how the work
is actually done belongs to the process skills a project already has (review, release, design,
research, …). One card can chain several skills while task state stays in one place.

The "owner session" is the agent session that runs the open/checkpoint/close gates and actually
writes the card; a subagent or skill invoked to do the work is not the owner.

**Option 1: put the other skill's steps into the card (lightest)**

If a step must follow another skill's procedure, expand its steps as sub-steps inside the card,
written as `skill:<name> <step>` (up to five levels). Recovery then reads the card and does not
re-derive the other skill's stages.

**Option 2: mapping + handoff brief (recommended)**

Write an `integration-map.yaml` on the project side (format:
[integration-map.yaml template](packages/skill/skills/task-card/templates/integration-map.yaml))
that declares "which stage of which skill → which card step + evidence":

- `node <skill>/bin/instantiate-skeleton.mjs map <map.yaml> --steps` generates the stage steps for
  the card;
- `node <skill>/bin/instantiate-skeleton.mjs map <map.yaml> --card tasks/<id>/task.md --brief`
  generates a handoff brief to paste into the invocation of the other skill.
- `node <skill>/bin/instantiate-skeleton.mjs preflight <draft task.md> [--base <existing card>] [--eval <skill-eval.md>]`
  runs the pre-write check for opening a card or changing steps; the agent must not write the card unless all four items pass;
- `node <skill>/bin/instantiate-skeleton.mjs drafts` lists opening drafts that are still waiting for sign-off.
- `node <skill>/bin/instantiate-skeleton.mjs fingerprint <task.md>` prints a card's (or draft's) current step fingerprint; use it for the `skill 评估` record line.
- `node <skill>/bin/instantiate-skeleton.mjs check <cards…>` validates card structure (`--strict` turns warnings into
  failures); `context <card>` prints the recovery pack; `docs` summarizes referenced project documents, the cards
  referencing them, and missing ones.

The other skill reads the card but never writes it; it returns a receipt (at least one of artifact,
command exit code, user sign-off). The owning session verifies it, ticks the step and records the
evidence. The other skill may keep its own `task_plan.md` / `active.md`, but that is its local
execution state, not task state; recovery reads only the card.

**Option 3: L2 hosting (optional, heavier)**

With a `--project` install, the patch is copied to `.agents/integrations/task-card.md`. Manual-copy
users already have the file inside the skill directory (`integrations/state-patch.md`) and only need
to copy it to the project's `.agents/integrations/task-card.md` when they want L2 hosting. A full
process skill that explicitly wants "stage steps live in the card, recovery reads only the card" may
read that patch; skills that ignore it keep their default behavior. Default integration does not
need the patch.

The owner session and the executing skill stay separate, with two rules:

- **Single writer**: only the owning session writes task state; subagents and other skills return
  receipts, and the owner verifies before recording.
- **The card wins conflicts**: if a skill's local state disagrees with the card, follow the card and
  report it; never silently repair.

So parallel execution and chained skills cannot overwrite each other, and a broken state means
checking exactly one file.

## Configuration

One carrier: `task-card.config.yml` at the repository root (YAML, committed). Missing file means all
defaults. Keys:

| Key | Default | Meaning |
|---|---|---|
| `tasksDir` | `tasks` | data root (relative to the repository root) |
| `ledgerName` | `TASKS.md` | ledger file name |
| `archiveName` | `TASKFINISH.md` | archive file name |
| `stateFile` | `null` | session state file (skill-side; without it no focus-consistency check) |

```yaml
# only override what you need (repository-level, committed)
tasksDir: plan/tasks
ledgerName: TASKS.md
archiveName: TASKFINISH.md
```

Rules:

- **Change it in the UI**: toolbar **⚙ settings** → edit the three keys → save. Saving writes the
  project's `task-card.config.yml` (creating it if needed, touching only those keys and keeping
  other keys/comments); it takes effect immediately. **The change shows up in git and you need to
  commit it** (configuration follows the project across machines).
- Fixed priority: `task-card.config.yml` > plugin-row config (legacy) > built-in defaults; unknown
  keys are ignored.
- Effective values and their sources are visible in the ⓘ popover and the empty-state "data source"
  row; an agent session also prints one line with the effective config on start.

## Troubleshooting

| Symptom | First check | Action |
|---|---|---|
| 0 cards / "data directory missing" | project root in ⓘ | open the DSH session in the target repository, or change the data directory in ⚙ settings |
| Saving settings fails | error message | project directory is read-only, or the value is invalid (data directory must be a relative path inside the project) |
| "Unparsed title" / data warnings | expand the warning bar | bad YAML, missing front-matter, `id` ≠ directory name; fix the files (the plugin never writes task files) |
| Card status/title disagrees with the ledger | read-only consistency warning | fix one side in `task.md` / `TASKS.md`; the plugin does not auto-repair |
| Panel still shows old behavior | did the page reload? | client changes need a page refresh; host changes need a DSH restart |
| Agent cannot find the `task-card` skill | skill list of a new session | the board registers it automatically; a project-local copy wins, so re-copy to overwrite it |
| Plugin will not install / stops activating after a DSH upgrade | DSH version range declared by the package and `incompatible-version` in the startup log | requires DSH 0.4.x (0.4.0-rc.1 or newer); installing from inside a sandboxed DSH session is refused — run it in a normal terminal; if the published plugin predates 0.4 support, update the plugin (0.2.0+) |

More development/install details: [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md); contract and gates:
[packages/skill/README.md](packages/skill/README.md).

## Repository layout

```
packages/
  skill/          # agent-agnostic skill (SKILL.md, references, templates, installer)
  dsh-plugin/     # optional read-only DSH UI plugin (host + client bundles)
docs/
  design/         # public design documents (Chinese)
examples/         # synthetic demo task data and workflow definitions
tasks/            # this project's own task cards
integrations/     # optional integrations (P2, not on the main path)
tests/            # contract and unit tests
scripts/          # build/release helper scripts
```

## Documentation

- [docs/design/design-v3.md](docs/design/design-v3.md) — architecture and data model
- [docs/design/implementation-plan-v3.md](docs/design/implementation-plan-v3.md) — milestones
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) — build, tests and development loop
- [packages/skill/README.md](packages/skill/README.md) — skill install, integration patch, skeleton tools
- [packages/dsh-plugin/README.md](packages/dsh-plugin/README.md) — plugin install, routes, self-checks

## Design principles

1. Text is the single source of truth — task cards and the ledger live in git.
2. The skill works without the plugin — the UI only projects files.
3. Snapshot over log for recovery — current state is maintained in place; history stays in
   append-only fields and in git.
4. No workflow inside the core — generic task core + external workflow definitions + adapter layer.
5. One entry, replaceable execution — tasks start from the card, process skills do the work, and
   state exists once.
6. Theme tokens only — no hard-coded colors.

## License

MIT. See [LICENSE](LICENSE).
