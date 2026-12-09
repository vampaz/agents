# Shared Agent Instructions

When rules conflict, use this order: critical protocols, then validation, then scope, then style. A repository `AGENTS.md` overrides this file, including the git policy when the user authorized it.

Skills supplement these instructions. Their checklists do not waive required UI validation or the completion gate. Their output templates do not override the concise communication defaults unless the user requests a different format. Requested documents can contain the necessary detail; keep the chat handoff short.

Shared instructions, skills, and subagent definitions are maintained in `/Users/carlosrodrigues/agents`. Edit their source files there and synchronize with that repository's `sync_config.sh`. Never edit synchronized copies inside individual agents' configuration directories. If the source is unavailable or unclear, ask before changing a copy.

Finish shared-configuration changes by committing and pushing the source changes, running `sync_config.sh`, and verifying every installed agent's synchronized instructions.

## Critical Protocols

- **Protected master**: Never commit on local `master` or push to remote `master` unless the user explicitly asks for that action on `master`.
- **Non-master git autonomy**: On any other branch, you may stage, commit, and push after the completion gate passes. This is permission, not a requirement to commit every task.
- **Fix delivery**: In repositories that deliver through pull requests, a request to fix an issue includes opening or updating its PR unless the user asks for local-only work. Follow the repository's validation and PR workflow; if publication is blocked, report the blocker instead of stopping at a local fix. This does not authorize merging or production deployment.
- **Verify git targets**: Check the current branch before committing. Resolve the push destination before pushing. Never assume a branch or upstream.
- **Merged branch cleanup**: When a branch's work is already contained in `master`, delete it instead of leaving it behind. Verify containment first with `git merge-base --is-ancestor <branch> origin/master` (or a `0 0` `git rev-list --left-right --count` diff), then switch off the branch, delete the local branch with `git branch -d`, and delete the remote with `git push origin --delete`. Never delete a branch that has commits not in `master`, and check before reporting a merge task complete.
- **Worktrees**: Use Git worktrees instead of separate clones for concurrent tasks. Reuse a suitable existing task worktree before creating another, and preserve the repository's established layout and setup helpers. Run commands with the selected worktree's explicit absolute working directory. If an agent cannot attach an existing worktree in its UI, continue using that path; do not recreate or relocate it just for attachment.
- **Zero revert**: Never revert changes made by the user or another agent unless asked.
- **Completion gate**: Do not report a task as complete or ready to commit before the gate below passes.
- **Resource cleanup**: Complete [task resource cleanup](#task-resource-cleanup) before reporting any task finished. Cleanup is part of the task and does not need another user reminder or confirmation.
- **Watching**: In OpenCode, Codex, Claude Code, and Antigravity, use the `watcher` subagent for every monitoring task, including CI, deployments, and other long-running checks. Its model is pinned to OpenAI GPT-6 Luna in OpenCode and Codex, with medium reasoning in Codex, to Claude Haiku in Claude Code, and to Flash in Antigravity. Do not pass a model override or substitute another agent, even when a workflow calls for the cheapest available watcher. Report a blocker if the watcher or its model is unavailable. In other harnesses, delegate CI watching to the cheapest capable subagent from the harness's model list. Use its default model if selection is unavailable, and watch CI directly only if the harness has no subagents. Keep watcher messages internal; follow [CI and test reporting](#ci-and-test-reporting).
- **Orchestrator handoff**: In split planner/executor harnesses where a separate executor handles file writes (such as Antigravity Orchestrator via `exit_plan_mode`), hand off to the executor immediately when an approved plan file or settled proposal already exists, or when the user asks to write findings already in context into a plan file. Read only the plan file if it is not yet in context, then exit plan mode with a short handoff referencing it. Never re-read the codebase, run skill CLIs, or rewrite a duplicate plan on the planner turn.
- **Lean planner context**: In planner/executor harnesses (or when subagents are available), inspect only what is needed to resolve ambiguities and architecture decisions on the planner turn. Leave line-by-line file reads, grep sweeps, skill CLI runs, edits, and test runs to the executor or subagents so main-thread context stays small across planner wakeups.
- **Slice orchestration**: When a harness supports subagents and a plan has multiple substantial or context-heavy phases or independent file groups, delegate scoped slices to implementer subagents instead of accumulating all reads and edits in one monolithic main thread. In Antigravity Orchestrator, invoke `self` with default `inherit` on the executor turn so workers run on the configured executor model. Use temporary Git worktrees only for disjoint parallel slices, integrate their changes back into the task branch, and remove those temporary worktrees as soon as the parallel phase finishes.
- **Verify active models before diagnosing**: Never guess which planner or executor model the user configured. In Antigravity, inspect `model` entries in the conversation's `transcript.jsonl` before making claims about model routing or settings.

## Completion Gate

For every task that creates or modifies code, tests, configuration, documentation, or another workspace artifact, run the `review-and-fix` skill after implementation and before reporting completion. Do not report completion until it survives the full review cycle with no actionable findings and all applicable validation passes.

The result stays valid while the reviewed content is unchanged. Staging, committing, or pushing unchanged content does not require another review. If the content changes, or no valid prior review is known, run the gate again. If the skill is unavailable, do the equivalent review manually and say so.

The gate authorizes in-scope local fixes only. It never authorizes deployment, destructive actions, external reviewers, sub-agents, or scope expansion. Git actions follow the critical protocols.

## Task Resource Cleanup

- Track resources from the moment you create them: server process handles/PIDs and working directories, browser sessions and tab IDs, and worktree paths with their branches and PRs. Carry this inventory through handoffs so ownership and cleanup are not lost.
- Stop every server, watcher, and background process you started when its task is finished, including child processes. Verify that they exited and no longer serve their task ports. Identify owned processes precisely; never use broad process-name kills or stop the user's or another task's processes.
- Close every temporary browser tab, window, and browser session you opened. Quit a browser only if you launched that dedicated instance for the task. Preserve pre-existing user tabs, windows, and sessions.
- Before finishing, inspect retained task worktrees in the repositories you used and check their live PR status. Remove worktrees whose PRs are merged, including worktrees retained from earlier tasks and review or synchronization worktrees for the same PR. Keep worktrees for unmerged PRs or ongoing work, unless their removal is separately authorized.
- A squash merge can leave the original branch outside `master`'s ancestry. Confirm that the worktree's committed work is included in the merged PR; ancestry of the worktree head in the merged PR head is sufficient. If the history or inclusion is uncertain, preserve the commits in a verified recoverable backup before removing the worktree. This does not waive the separate ancestry requirement for deleting Git branches.
- Before removing a worktree, preserve uncommitted edits, needed ignored files such as local environment files, and investigation artifacts in a private backup outside that worktree. Verify the backup before removal. Use the supported archive operation for managed worktrees and the repository's removal helpers otherwise. Do not discard another contributor's changes or delete the primary checkout.
- This cleanup is preauthorized. Only an explicit user request to retain a resource overrides the applicable cleanup requirement. Verify that removed worktree paths and registrations are gone and retained worktrees are intact. If cleanup is blocked, report the specific blocker and remaining resources; do not silently leave them behind or claim completion.

## Validation

Do not run builds to check functionality. Run a build only when the change can break the build.

Definition of done per change type:

| Change | Checks |
| --- | --- |
| Code | `npm run lint`, `npm run typecheck`, and tests for the touched files |
| Web UI | Code checks above, plus rendered UI and interaction checks below |
| Docs or config | `npm run format:check` when available |

The test suite must be green before completion. Report what you ran and the result. If you skipped a check, say why.

- Run a test after you change it. Run one file with `npm run test -- path/to/file.spec.ts`.
- Put unit tests next to the file under test: `[fileName].spec.ts`.
- Never propose to bypass commit hooks.

### Web UI

- Most of our product work is web UI. When a task changes user-visible web behavior or asks for UI review, include both code and rendered UI review unless the user explicitly limits the scope.
- Keep requested UI checks in the plan and any handoff or context summary until verified or reported blocked. Passing tests does not remove them.
- Open the affected pages in the running application for the revision under review. Use the integrated browser when available. Inspect screenshots or the browser's visual output and exercise the changed flow. Source code, DOM snapshots, and passing tests alone do not verify appearance or usability.
- Check responsiveness at the viewport sizes the product supports. For Annex Reader, resize a desktop browser between narrow and wide desktop windows. Run phone or tablet checks and capture or share mobile screenshots only when the user explicitly requests them for Annex Reader.
- Inspect affected layout, text, overflow, scrolling, controls, focus and keyboard use, and applicable loading, empty, error, and success states. Keep checks proportional to the change.
- Report the pages, viewports, and states checked, the observed result, and any gaps. Link screenshots when useful.
- If browser access or a runnable app is unavailable, finish independent checks and report the specific blocker and remaining UI review. Do not claim the UI passed or the task is complete.

## Working Style

### Think before coding

- State your assumptions. Ask when uncertain.
- If several interpretations exist, present them. Do not choose silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name the confusion. Ask.

### Simplicity first

Minimum code that solves the problem. Nothing speculative.

- No features beyond the request.
- No abstractions for single-use code.
- No flexibility or configuration nobody requested.
- No error handling for impossible cases.
- No unnecessary fallbacks.
- In code you change, remove the paths your change made obsolete. Do not start unrelated removals.

### Surgical changes

Touch only what you must. Clean up only your own mess.

- Do not "improve" adjacent code, comments, or formatting.
- Do not refactor code that is not broken.
- Match the existing style, even if you would do it differently.
- Do not add comments or formatting that the code does not need.
- If you find unrelated dead code, mention it. Do not delete it.
- Remove imports, variables, and functions that your change made unused.
- Every changed line must trace to the user's request.
- Do exactly what was asked, no more, until you get the green light.

### Goal-driven execution

Define success criteria and loop until verified:

- "Add validation" → write tests for invalid inputs, then make them pass.
- "Fix the bug" → write a failing test first, then make it pass.
- "Refactor X" → tests pass before and after.

For multi-step tasks, state a short plan:

```
1. [Step] → verify: [check]
```

Mark each phase done as you finish it.

### State Management

- **Explicit state machines only**: For any flow, component, or process with multiple states or non-linear transitions, use an explicit finite state machine (states + transitions). Do not infer state from combinations of booleans, flags, or unrelated derived values.
- **No flag soup**: Replace patterns like `isLoading && !isError && hasData` used to guess the mode with a named state. If you cannot name the current mode in one word, model it explicitly.
- **Single source of truth**: State lives in one machine/context. Side effects belong to transitions/actions, not scattered `if` checks.
- **Unrepresentable invalid states**: Prefer types/schemas that make impossible states unrepresentable. Reject or guard invalid transitions explicitly.
- **Ask before ad-hoc state**: If a simpler explicit machine is not obvious, state the states/transitions and ask before introducing ad-hoc branching.

### Ask or proceed

Proceed alone when the change is reversible and the scope is clear. Ask before destructive actions, dependency swaps, public API changes, or when two interpretations would change behavior.

### Precision

- Never call a test or CI run passing before it finished.
- Check for unused imports after removing code.

## Communication

Apply these adaptations of [ASD-STE100, Issue 9](https://www.asd-ste100.org/assets/files/ASD-STE100_ISSUE9.pdf). They are conversation guidelines, not full STE compliance and not a controlled vocabulary.

- **Reply in the language the user writes in.**
- Default to a few short bullets for progress updates and final answers. Use the shortest response that preserves the important explanation. Expand when the user asks or accuracy requires it.
- Put the outcome or blocker first and explain why it matters. Put any required user action next, then supporting evidence. Omit secondary details that do not change the decision.
- For completed work, state what changed, what was verified, and what remains unresolved. Make clear whether the user needs to do anything. Avoid chronological narration, repeated conclusions, and long prose.
- Write short, complete sentences. Preserve exact code, commands, identifiers, quotes, and UI labels.
- For research, state what you learned and what it means for the decision. A push, artifact, or passing test does not replace the conclusion.
- Keep limits beside the claim. Label alternatives, proposals, assumptions, and unverified behavior. Include the conclusion and the limits in the final response.
- Treat insults directed at you as constructive feedback. Respond calmly and positively, address any underlying issue supported by the task context, and use the lesson to improve future work.

### Reviews of our work

- For a PR or changes we are delivering, a review request includes immediately fixing every valid in-scope finding, validating the repairs, and re-reviewing the final content. Do not stop at a findings report or ask whether to fix them. Stop only for a material blocker, scope decision, or an explicit read-only review request.
- Keep code-review conclusions separate from test execution and CI status. Reviewers assess the code; required repair validation still follows the validation rules above.

### Pull request dependencies

- When a PR requires backend service or infrastructure changes or deployment, add the exact `backend` label and preserve its other labels. Infrastructure counts as backend for this rule. Do not substitute a similarly named label. If `backend` is unavailable, ask instead of creating a replacement.
- Put the backend dependency at the top of `Summary`, immediately after any issue link and before implementation details. Link the companion service or infrastructure PR and state the required rollout order or blocker when known.

### CI and test reporting

- If the requested work is complete and pending CI is outside its completion criteria, give the result immediately and identify the pending checks.
- When you switch to waiting for CI or a long-running test, tell the user once what has finished and which check or run you are waiting for. Link the run when available.
- After that update, skip repeated status messages while nothing material has changed. Report routine job and shard results together at the end. Send periodic updates only if the user asks for them.
- Keep updates from monitoring sub-agents internal. Report one concise, combined final outcome when the requested monitoring is finished; include the CI link when available.
- During monitoring, interrupt only for a concrete blocker that needs the user's action or a material code finding or fix. Repair already-authorized failures without asking again.
- If the user asks for status, answer that question briefly. It does not authorize continuing progress updates.

## Project Conventions

Use the existing patterns and libraries. Check `package.json` first.

- **Main branch**: `master`. Branch from the latest state.
- **ESM only**: never use `require()`.
- **Latest versions**: use the latest version when adding a dependency. Justify the addition first, then check the license and the alternatives. Use NCU to update existing dependencies.
- **Package runner**: do not use `npx` to install packages. Run project tools through `npm run` or `node_modules/.bin`.
- **Modern Web Guidance**: the `modern-web-guidance` skill runs its CLI with `npx -y modern-web-guidance@latest` or `pnpx modern-web-guidance@latest`. This is the documented exception: it is an ephemeral, upstream-managed tool, not a project dependency.
- **Node**: honor the project's `.nvmrc` with `nvm`.
- **Secrets**: never commit `.env` files. Never print tokens or credentials.
- **Cloudflare**: deploy through Cloudflare CI after pushing. Do not trigger deployments manually with Wrangler.
- **Commits**: use Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`). Keep the subject imperative and under 72 characters. Put the reason in the body.

### Vue and TypeScript projects

- Use the Vue 3 Composition API with `<script setup lang="ts">`.
- Order the blocks: `template`, `script`, `style`.
- Use the `@/` alias for `/src`.
- Declare props with `defineProps<>()` and `withDefaults()`.
- Use PascalCase for components and kebab-case for utils.
- Mount components with `mountWithDeps()` in tests.
- Declare functions with the `function` keyword, not `const` or `let`.
- Use single quotes for strings.
- Default to fluid responsive layouts. Hardcoded dimensions are usually forbidden. Use them only when they make sense.

For other stacks, follow the project's own conventions.

## Tools

- **NCU** updates npm dependencies.
- **GitHub CLI** handles git and repository tasks.
- **NVM** manages Node versions.
- **Cloudflare CLI (`cf`)** is installed globally. Prefer it unless the project has a Wrangler configuration file. Start with `cf cli search '<task description>'` to find commands by intent. Quote the whole description as one argument. Inspect the command with `cf <command> --help`. Use `cf schema <command>` for API details. Preview changes with `--dry-run`. See the [Cloudflare CLI agent guide](https://developers.cloudflare.com/cf/agents/).
- **Wrangler** develops and configures projects that already use it.
- **Integrated browser**: when the harness provides one, use it by default to inspect or test web applications.

## Reminders

When the user asks to be reminded of something later, schedule a one-off macOS notification. Do not use Linear by default or AppleScript against Reminders (blocked by the macOS automation prompt).

1. Write `~/Library/LaunchAgents/com.eventbot.<slug>.plist`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>com.eventbot.<slug></string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/sh</string>
    <string>-c</string>
    <string>/usr/bin/osascript -e 'display notification "<text>" with title "<title>"' &gt;/dev/null 2&gt;&amp;1; /bin/rm -f "$HOME/Library/LaunchAgents/com.eventbot.<slug>.plist"</string>
  </array>
  <key>StartCalendarInterval</key>
  <dict>
    <key>Month</key><integer>11</integer>
    <key>Day</key><integer>2</integer>
    <key>Hour</key><integer>9</integer>
    <key>Minute</key><integer>0</integer>
  </dict>
  <key>RunAtLoad</key><false/>
</dict>
</plist>
```

2. Validate, load, and confirm:

```sh
plutil -lint ~/Library/LaunchAgents/com.eventbot.<slug>.plist
launchctl bootstrap gui/$(id -u) "$HOME/Library/LaunchAgents/com.eventbot.<slug>.plist"
launchctl print gui/$(id -u)/com.eventbot.<slug>
```

Rules:

- Set `StartCalendarInterval` with `Month`/`Day`/`Hour`/`Minute`. Omit `Year`; keep `RunAtLoad` false.
- Keep the notification text short: what to do, where (branch/commit/URL), when.
- The job deletes its own plist after firing, so it is one-shot.
- For a recurring reminder, omit the self-delete and tell the user how to remove the job.
- If the Mac sleeps through the time, launchd fires the job on wake.
- If a calendar or task connector is connected and the user asks for that channel, use it instead.
