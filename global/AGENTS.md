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

### Authorization

- Never revert changes made by the user or another agent unless asked.
- Never commit on local `master` or push to remote `master` unless explicitly authorized for that action.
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

Delete branches whose work is already contained in `master`. Verify containment first:

```sh
git merge-base --is-ancestor <branch> origin/master
```

Alternatively, confirm a `0 0` result from `git rev-list --left-right --count <branch>...origin/master`.

Switch off the branch, delete it locally with `git branch -d`, and remotely with `git push origin --delete`.

Never delete branches containing commits absent from `master`. Check branch cleanup before reporting a merge task complete.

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

- State assumptions. When uncertain, stop, explain the ambiguity and ask. Present competing interpretations instead of choosing silently.
- Proceed independently when the scope is clear and the change is reversible.
- Ask before destructive actions, dependency swaps, public API changes or decisions where interpretations change behavior.
- Suggest simpler approaches when available. Push back when warranted.

### Simplicity and precision

Make the smallest change that satisfies the request.

- Every changed line must serve the requested outcome. Avoid unrelated refactoring, formatting, comments and cleanup.
- Avoid speculative features, single-use abstractions, unnecessary configuration, impossible-case handling and unnecessary fallbacks.
- Match existing style and patterns.
- Remove code, imports, variables and functions made obsolete by your changes. Mention unrelated dead code without removing it.

### Goal-driven execution

Define success criteria and verify them before completion.

- **Validation changes** — Write tests for invalid inputs, then make them pass.
- **Bug fixes** — Write a failing regression test first, then make it pass.
- **Refactoring** — Verify tests pass before and after.

For multi-step tasks, provide a short plan with a verification check for each step. Mark phases complete as you finish them.

### Planning and delegation

In split planner/executor harnesses, immediately hand off to the executor when an approved plan or settled proposal exists, or when the user asks to save findings already in context to a plan file.

Read only the plan if needed. Use `exit_plan_mode` where applicable, with a short handoff referencing the plan. Do not repeat investigation, run skill CLIs or rewrite settled plans on the planner turn.

When planner/executor separation or subagents are available:

- Limit planner investigation to ambiguities and architecture decisions. Leave detailed reads, searches, skill CLIs, edits and tests to executors or subagents.
- When subagents are available and a plan has multiple substantial or context-heavy phases or independent file groups, delegate scoped slices to implementer subagents.
- Use temporary worktrees only for disjoint parallel slices. Integrate their changes into the task branch and remove temporary worktrees immediately afterward.

In Antigravity Orchestrator, invoke `self` with default `inherit` on the executor turn.

Never guess configured planner or executor models. In Antigravity, verify `model` entries in the conversation's `transcript.jsonl` before diagnosing model routing or settings.

## 4. Implementation

### Project conventions

Follow existing project patterns and libraries. Check `package.json` first.

- **Branches** — Branch from the latest `master`.
- **Modules** — Use ESM only. Never use `require()`.
- **Node** — Honor `.nvmrc` through NVM.
- **Dependencies** — Justify additions first. Check licenses and alternatives, then use the latest version. Update existing dependencies with NCU.
- **Package execution** — Use `npm run` or `node_modules/.bin`. Do not install packages through `npx`.
- **Modern Web Guidance** — The documented exception is `npx -y modern-web-guidance@latest` or `pnpx modern-web-guidance@latest` for its ephemeral upstream CLI.
- **Commits** — Use Conventional Commits with imperative subjects under 72 characters. Explain the reason in the body.
- **GitHub** — Use GitHub CLI for GitHub and repository tasks.

### State management

Use explicit finite state machines for flows, components and processes with multiple states or non-linear transitions.

- Represent modes with named states and explicit transitions. Never infer them from combinations of flags or unrelated derived values.
- Keep state in one machine or context. Place side effects in transitions or actions.
- Prefer types and schemas that make invalid states unrepresentable. Reject or guard invalid transitions.
- If a mode cannot be named in one word, model it explicitly.
- If a simple explicit machine is unclear, describe the states and transitions and ask before introducing ad-hoc branching.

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

Run applicable checks before completion.

| Change | Required checks |
| --- | --- |
| Code | `npm run lint`, `npm run typecheck`, and tests for touched files |
| Web UI | Code checks and rendered UI validation |
| Documentation or configuration | `npm run format:check` when available |

- The test suite must be green before completion.
- Run every test you change. Run individual files with `npm run test -- path/to/file.spec.ts`.
- Place unit tests alongside their implementation as `[fileName].spec.ts`.
- Run builds only when the change could break the build. Do not use builds to validate functionality.
- Report completed checks, results and reasons for skipped checks. Never claim a test or CI run passed before it finishes.

### Web UI

For user-visible web changes and UI reviews, perform both code and rendered UI validation unless the user explicitly limits the scope.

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

### Reviews of our work

When reviewing a PR or changes we are delivering, immediately fix valid in-scope findings, validate the repairs and review the final content again.

Stop only for a material blocker, a scope decision or an explicit read-only review request.

Keep review conclusions separate from test execution and CI status. Repairs remain subject to validation requirements.

### Backend dependencies

When a PR requires changes to or deployment of backend services or infrastructure:

- Add the exact `backend` label and preserve existing labels. Ask if the label is unavailable. Never create or substitute another label.
- Place the dependency at the top of `Summary`, immediately after any issue link and before implementation details.
- Link companion PRs and state the required rollout order or known blocker.

## 7. Resource cleanup

Cleanup is preauthorized and mandatory before completion. Only an explicit user request to retain a resource overrides it.

Track resources from creation and preserve their ownership details through handoffs.

### Processes and browsers

- Track process handles, PIDs, working directories, browser sessions and tab IDs.
- Stop task-owned servers, watchers, background processes and their children. Verify process termination and that they no longer serve their task ports.
- Never use broad process-name kills or stop unrelated processes.
- Close temporary browser tabs, windows and sessions. Quit browsers only when launched as dedicated task instances. Preserve pre-existing sessions.

### Worktree cleanup

Track worktree paths, branches and associated PRs.

Before finishing, inspect retained task worktrees in every repository used and check live PR status.

- Remove worktrees for merged PRs, including earlier task, review and synchronization worktrees.
- Retain worktrees for unmerged PRs or ongoing work unless separately authorized to remove them.
- Confirm committed work is included in the merged PR. Ancestry of the worktree head in the merged PR head is sufficient, including squash merges.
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
