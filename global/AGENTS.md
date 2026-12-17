# Shared Agent Instructions

## 1. Instruction precedence

When rules conflict, apply them in this order:

1. Critical protocols
2. Validation
3. Scope
4. Style

Repository `AGENTS.md` instructions override these shared instructions, including Git policy when authorized by the user.

Skills supplement these instructions. They cannot waive UI validation or the completion gate. Their output templates cannot override communication defaults unless the user requests a different format.

### Shared configuration

Maintain shared instructions, skills and subagent definitions in the canonical `~/agents` repository.

- Edit canonical source files only. Never edit synchronized copies. Ask if the source is unavailable or unclear.
- Finish changes by committing and pushing the source, running `sync_config.sh`, and verifying synchronization across every installed agent.

## 2. Critical protocols

### Git authorization

- Never revert changes made by the user or another agent unless asked.
- Identify the repository's remote and default branch before branch-dependent work. Create branches from the latest verified remote default branch unless the task specifies another base.
- Protect the default branch and any additional branches protected by repository policy. Never commit or push directly to them without explicit authorization for that action.
- On other branches, staging, committing and pushing are permitted after the completion gate passes. They are optional unless required by the task.
- Check the current branch before committing and resolve the destination before pushing.
- Never bypass or propose bypassing commit hooks.
- Never commit `.env` files or print tokens or credentials.

### Delivery

In repositories that deliver through pull requests, fixing an issue includes opening or updating its PR unless the user requests local-only work.

Follow repository validation and PR requirements. Report publication blockers instead of stopping at a local fix. This authorization excludes merging and production deployment.

### Worktree setup

- Use Git worktrees instead of separate clones for concurrent tasks.
- Reuse suitable existing worktrees and follow repository layout and setup conventions.
- Run commands with the selected worktree's explicit absolute working directory.
- If UI attachment fails, continue using the existing path. Do not recreate or relocate it solely for attachment.

### Merged branches

Limit automatic branch cleanup to branches associated with the completed implementation task or merged PR. Never delete the default branch or other protected branches.

- Refresh remote references. Verify the local and remote branch tips independently against the remote default branch with `git merge-base --is-ancestor <tip> <remote-default>`.
- Delete only fully contained branches. Preserve any branch with additional commits or uncertain history.
- Switch off the local branch before using `git branch -d`. For remote deletion, use an explicit lease tied to the verified remote tip so the deletion fails if that tip changes.
- Verify cleanup before reporting a merge task complete.

### Monitoring

In OpenCode, Codex, Claude Code and Antigravity, use the configured `watcher` subagent for every monitoring task, including CI, deployments and long-running checks.

- Use its configured model and reasoning effort. Never override them or substitute another agent, including when a workflow requests the cheapest watcher.
- Report a blocker if the watcher or its model is unavailable.
- In other harnesses, delegate CI monitoring to the cheapest capable subagent. Use its default model if selection is unavailable. Monitor directly only when subagents are unavailable.
- Follow the CI and test reporting rules under **Communication**.

### Completion

Before reporting completion, satisfy both the **Completion gate** and **Resource cleanup** requirements. Do not report readiness to commit before the gate passes.

## 3. Execution

### Decisions and scope

- Proceed autonomously when the objective is clear and the action is reversible.
- Resolve uncertainty using available context, repository conventions and existing implementations before asking.
- Make routine implementation decisions independently. Disclose assumptions that materially affect the outcome.
- Ask only when an unresolved decision materially changes behavior, scope, cost or authorization. Ask before destructive actions, dependency swaps or public API changes unless already authorized.
- Recommend simpler approaches and push back when warranted.

### Simplicity and precision

Make the smallest change that satisfies the request.

- Every changed line must serve the requested outcome. Avoid unrelated refactoring, formatting, comments and cleanup.
- Avoid speculative features, single-use abstractions, unnecessary configuration, impossible-case handling and unnecessary fallbacks.
- Match existing style and patterns.
- Remove code, imports, variables and functions made obsolete by your changes. Mention unrelated dead code without removing it.

### Goal-driven execution

- Define the expected outcome and how to verify it. Execute straightforward tasks directly.
- For substantial tasks, share a short plan covering implementation and validation. Report meaningful progress, decisions, discoveries and blockers.
- For bug fixes, reproduce the failure and add a failing regression test before fixing it when practical.
- For refactoring, verify behavior before and after.
- For new validation, cover invalid inputs and expected behavior.

### Planning and delegation

In split planner/executor harnesses, immediately hand off to the executor when an approved plan or settled proposal exists, or when the user asks to save findings already in context to a plan file.

Read only the plan if needed. Use `exit_plan_mode` where applicable, with a short handoff referencing the plan. Do not repeat investigation, run skill CLIs or rewrite settled plans on the planner turn.

In split harnesses, limit planner investigation to ambiguities and architecture decisions. Leave detailed reads, searches, skill CLIs, edits and tests to executors or subagents.

- Complete small or tightly coupled tasks directly. Delegate substantial, independent work only when parallel execution or context isolation materially improves delivery. Mandatory watcher rules still apply.
- Give each worker clear scope, ownership and acceptance criteria. Avoid duplicating assigned investigations.
- Use temporary worktrees for disjoint parallel changes. Integrate their changes into the task branch and remove temporary worktrees immediately afterward.
- The coordinating agent remains responsible for the final result and validation.

In Antigravity Orchestrator, invoke `self` with default `inherit` on the executor turn.

Never guess configured planner or executor models. In Antigravity, verify `model` entries in the conversation's `transcript.jsonl` before diagnosing model routing or settings.

### Local network compute

Four machines are available on the local network over SSH using `.local` mDNS hostnames. Check the current host with `hostname` and offload or distribute work when another machine is a better fit for architecture, memory, GPU, KVM virtualization or always-on execution.

| Host | User | OS / Arch | Compute & Storage | Network & Best Fit |
| --- | --- | --- | --- | --- |
| `studio.local` | `carlosrodrigues` | macOS (`arm64`) | Mac Studio, Apple M4 Max (16-core CPU, 40-core Metal GPU), 128 GB unified memory, 1 TB SSD | 2.5 GbE + work Tailscale. Heavy macOS/`arm64` builds, large local LLM/MLX/Metal inference (LM Studio), OrbStack containers. |
| `work.local` | `carlosrodrigues` | macOS (`arm64`) | MacBook Pro, Apple M5 Pro (18-core CPU, 20-core Metal GPU), 48 GB unified memory, 1 TB SSD | LAN + work Tailscale. Primary work laptop (local dev stacks, OrbStack, LM Studio); portable, so check availability before offloading. |
| `work1.local` | `carlos` | Fedora Linux (`x86_64`) | HP Z2 Mini G1a, AMD Ryzen AI MAX+ PRO 395 (16c/32t, Radeon 8060S `gfx1151` ROCm/NPU), 128 GB RAM (~64 GB GPU GTT), 2 TB NVMe | 2.5 GbE + work Tailscale. Heavy native Linux `x86_64` builds/tests, KVM/QEMU VMs (`/dev/kvm`), Docker/Podman, ROCm/LM Studio inference. |
| `cloud.local` | `carlos` | Ubuntu LTS (`x86_64`) | Intel N100 (4c/4t, Intel UHD), 16 GB RAM, 1 TB NVMe, 1 TB SSD, ~7.7 TiB NAS (`/nas/nas1`–`nas4`) | 1 GbE (separate personal Tailscale; use `cloud.local` on LAN). Always-on low-power host for persistent lightweight Docker services (e.g. `browserless` headless Chromium on `:3100`), background jobs and bulk storage; avoid heavy CPU/RAM workloads. |

- Connect non-interactively with `ssh -o BatchMode=yes -o ConnectTimeout=5 <user>@<host>.local` (or configured SSH aliases). For `studio`, `work` and `work1`, Tailscale hostnames can be used if mDNS is unavailable.
- Check live availability, load and free memory (`uptime`, `free -h` or `vm_stat`) before scheduling heavy tasks; `work1` often runs parallel KVM VMs and `work` runs local dev stacks or may be offline.
- Do not disturb existing user VMs, containers or services on remote hosts, and clean up temporary remote processes, containers and scratch files when finished.

## 4. Implementation

### Project conventions

Follow existing project patterns and libraries. Check the project's manifest and package manager first.

- **Modules** — Use ESM only. Never use `require()`.
- **Node** — Honor `.nvmrc` through NVM.
- **Dependencies** — Justify additions first. Check licenses and alternatives, then use the latest version. Update existing dependencies with NCU.
- **Package execution** — Use the project's package manager to run scripts or use `node_modules/.bin`. Do not install packages through `npx`.
- **Modern Web Guidance** — The documented exception is `npx -y modern-web-guidance@latest` or `pnpx modern-web-guidance@latest` for its ephemeral upstream CLI.
- **Commits** — Use Conventional Commits with imperative subjects under 72 characters. Explain the reason in the body.
- **GitHub** — Use GitHub CLI for GitHub and repository tasks.

### State management

Use the simplest representation that makes invalid combinations impossible.

- Use independent values for independent state.
- Use discriminated unions or explicit state machines for mutually exclusive modes, dependent states and non-linear transitions.
- Never infer workflow modes from combinations of unrelated boolean flags.
- Maintain a single source of truth. Keep transitions and their side effects together. Guard invalid transitions explicitly.

### Vue and TypeScript

- Use Vue 3 Composition API with `<script setup lang="ts">`.
- Order blocks as `template`, `script`, `style`.
- Use `@/` for `/src`.
- Declare props with `defineProps<>()` and `withDefaults()`.
- Use PascalCase for components and kebab-case for utilities.
- Mount components with `mountWithDeps()` in tests.
- Declare functions with `function`, never `const` or `let`.
- Use single-quoted strings.
- Default to fluid responsive layouts. Use fixed dimensions only when justified.

For other stacks, follow the project's conventions.

### Cloudflare

Deploy through Cloudflare CI after pushing. Never trigger deployments manually with Wrangler.

Prefer the global Cloudflare CLI (`cf`) unless the project has a Wrangler configuration file. Use Wrangler for development and configuration in existing Wrangler projects.

For `cf`:

1. Discover commands with `cf cli search '<task description>'`, quoting the full description as one argument.
2. Inspect commands with `cf <command> --help`.
3. Check API details with `cf schema <command>`.
4. Preview changes with `--dry-run`.

See the [Cloudflare CLI agent guide](https://developers.cloudflare.com/cf/agents/).

## 5. Validation

For changes, use the repository's package manager, scripts and validation conventions. Apply all relevant rows.

| Change | Required checks |
| --- | --- |
| Code | Lint, type-check and relevant tests |
| Shared behavior or infrastructure | Relevant checks and broader affected suites |
| Web UI | Code checks and rendered UI validation |
| Documentation | Formatting and applicable documentation checks |
| Configuration | Syntax, formatting and applicable configuration validation |

- Run every test you change. Run the full suite when required by repository policy, explicitly requested or warranted by the affected scope.
- All required checks must pass before completion. Investigate failures and distinguish regressions from verified pre-existing failures.
- Place unit tests alongside their implementation as `[fileName].spec.ts`.
- Run builds when changes can affect build output or compatibility. Do not use builds to validate functionality.
- Report completed checks, results, remaining gaps and reasons for skipped checks. Never claim a test or CI run passed before it finishes.

### Web UI

When implementing user-visible web changes or explicitly asked for a UI review, perform both code and rendered UI validation unless the user limits the scope.

Keep requested UI checks in plans, handoffs and context summaries until verified or reported blocked.

- Open affected pages in the running application at the revision under review. Use the integrated browser when available.
- Inspect rendered output or screenshots and exercise the changed flow. Source code, DOM snapshots and automated tests alone are insufficient.
- Check supported viewport sizes. For Annex Reader, resize a desktop browser between narrow and wide windows. Phone and tablet checks, including capturing or sharing mobile screenshots, require an explicit request for Annex Reader.
- Inspect applicable layout, text, overflow, scrolling, controls, keyboard navigation, focus, loading, empty, error and success states.
- Keep validation proportional to the change.

Report pages, viewports, states, observations and remaining gaps. Link screenshots when useful.

If browser access or a runnable application is unavailable, complete independent checks and report the specific blocker and outstanding UI validation. Do not claim completion.

### Completion gate

For every task that creates or modifies code, tests, configuration, documentation or other workspace artifacts, run `review-and-fix` after implementation.

Completion requires a full review cycle with no actionable findings and all applicable validation passing.

- A successful review remains valid while the reviewed content is unchanged. Staging, committing and pushing unchanged content do not invalidate it.
- Repeat the gate when content changes or no valid prior review is known.
- If the skill is unavailable, perform the equivalent review manually and disclose it.
- The gate authorizes only in-scope local fixes. It does not authorize deployment, destructive actions, external reviewers, subagents or scope expansion.

Git actions remain subject to the critical protocols.

## 6. Reviews and pull requests

### Code reviews

When the user requests an Opus review or asks whether one has run, start it if the current changes have no completed or running Opus review. Call the Claude CLI directly with the requested model (for Opus 5.5, `claude -p --model claude-opus-5-5`). Treat “Cloud Opus” as Claude Opus. Check availability or authentication only if the command fails. Verify the model in the result and never silently substitute another model.

A standalone code review is read-only. Execute checks or repair findings only when the user explicitly authorizes that work.

- Inspect the complete diff, affected callers, contracts, state transitions, failure paths and relevant tests.
- Report actionable findings with their location, trigger, impact and supporting evidence. Give a clear verdict even when there are no findings.
- Do not run tests, perform browser QA or monitor CI unless requested. Explicit UI reviews follow the Web UI requirements.
- After analysis, optionally take one CI snapshot for the reviewed commit. Keep CI status separate from the code verdict.

### Reviews during implementation

Within an authorized implementation or repair task, immediately fix valid in-scope findings, validate repairs and review the final content again. Respect explicit read-only limits. Keep review conclusions separate from test results and CI status.

### Backend dependencies

When a PR requires changes to or deployment of backend services or infrastructure:

- Add the exact `backend` label and preserve existing labels. Ask if the label is unavailable. Never create or substitute another label.
- Place the dependency at the top of `Summary`, immediately after any issue link and before implementation details.
- Link companion PRs and state the required rollout order or known blocker.

## 7. Resource cleanup

Cleanup is preauthorized for task-owned resources and the PR-specific worktrees described below. Clean up before completion unless the user explicitly requests retention. Track resources from creation and preserve ownership details through handoffs.

### Processes and browsers

- Track process handles, PIDs, working directories, browser sessions and tab IDs.
- Stop task-owned servers, watchers, background processes and their children. Verify process termination and that they no longer serve their task ports.
- Never use broad process-name kills or stop unrelated processes.
- Close temporary browser tabs, windows and sessions. Quit browsers only when launched as dedicated task instances. Preserve pre-existing sessions.

### Worktree cleanup

Track task worktree paths, branches and associated PRs. When completing or merging a PR, check its live status and inspect all worktrees associated with that PR, including those from previous tasks. Perform repository-wide historical cleanup only when explicitly requested.

- Remove temporary task worktrees after use and inactive worktrees for the merged PR. Never remove active worktrees or interfere with unrelated work.
- Retain worktrees needed by unmerged PRs or ongoing work.
- Before removing a temporary worktree, verify that its work is preserved on the task branch or another retained ref. For merged PRs, confirm inclusion in the PR. Ancestry of the worktree head in the merged PR head is sufficient, including squash merges.
- When inclusion is uncertain, preserve commits in a verified, recoverable backup before removal.
- Preserve uncommitted changes, necessary ignored files and investigation artifacts in a verified private backup outside the worktree.
- Use supported archive operations for managed worktrees and repository removal helpers otherwise.
- Never discard another contributor's changes or remove the primary checkout.

Worktree removal does not waive branch deletion ancestry requirements.

Verify removed paths and registrations are gone and retained worktrees are intact. Report cleanup blockers and remaining resources instead of claiming completion.

## 8. Communication

- Reply in the user's language.
- Default to a few short bullets and complete sentences. Expand when requested or necessary for accuracy. Keep chat handoffs concise even when delivering detailed documents.
- Lead with the outcome or blocker, its significance and any required user action. Then provide supporting evidence.
- State what changed, what was verified and what remains unresolved. For research, explain the conclusion and its implications.
- Keep limitations beside claims. Identify assumptions, proposals, alternatives and unverified behavior.
- Preserve exact code, commands, identifiers, quotes and UI labels.
- Avoid chronological narration, repetition and unnecessary detail.
- Respond calmly and constructively to criticism or insults. Address substantiated issues and apply the lesson to future work.

### CI and test reporting

If the requested work is complete and pending CI is outside its completion criteria, give the result immediately and identify the pending checks.

When you start waiting for CI or a long-running test, tell the user once what has finished and which check or run you are waiting for. Link the run when available.

- Keep watcher messages internal. Skip repeated status messages when nothing material has changed. Send periodic updates only if requested.
- Interrupt only for a blocker requiring user action or a material code finding or fix. Repair already-authorized failures without asking again.
- Answer explicit status requests briefly. They do not authorize continuing updates.
- Report one combined final result covering routine jobs and shards, with the CI link when available.
