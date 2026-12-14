---
name: review-and-fix
description: Review and repair authorized changes to code, tests, documentation, configuration or other workspace artifacts before reporting completion. Skip standalone read-only reviews, investigations and assessments.
---

# Review and Fix

## Scope

Follow the applicable `AGENTS.md` instructions. Fix only findings covered by existing authorization. Preserve unrelated, pre-existing and concurrent work.

This skill grants no additional authority for Git operations, deployment, external reviewers, delegation or scope expansion. Follow the shared authorization and mandatory monitoring rules, including use of the configured watcher where required.

Resolve implementation questions using available context and repository conventions. Ask only about unresolved decisions that materially affect behavior, scope, cost or authorization.

## Actionable findings

A finding qualifies for repair when it meets all of these conditions:

- The current task introduced or exposed a concrete, demonstrable problem.
- The problem materially affects correctness, requirements, security, performance, accessibility, maintainability or runtime behavior.
- A clear, safe repair fits the authorized scope.

Exclude subjective preferences and unrelated defects. Report material issues that prevent completion but require broader authorization as blockers.

## Review

Review the complete task diff and affected behavior on every iteration. Finish the review before deciding what to repair.

- Check the user's requirements and requested checks against the result. Look for accidental files, unrelated edits, generated noise, secrets, unused code, unnecessary abstractions, instruction violations and interference with other contributors' work.
- Trace changed code through callers, tests and affected flows. Check assumptions, edge cases, failure paths, async behavior, stale state, concurrency, types, compatibility, accessibility, security and performance. Verify that tests demonstrate the intended behavior.
- Apply the repository's validation requirements and the shared `AGENTS.md` **Validation** section. For web UI changes, trace the affected flow and expected visible states and follow the mandatory **Web UI** checks.
- Reuse successful check results only while the validated content, relevant dependencies and conditions remain unchanged. Run outstanding required checks and wait for their results.
- Reinspect the diff after formatting, tests or file generation. If they change the reviewed content, review the updated revision again.

## Repair and repeat

For actionable findings, follow these steps:

1. Reproduce each defect and add failing regression coverage before fixing it when practical.
2. Apply the smallest safe fixes for all actionable findings.
3. Rerun affected checks.
4. Return to **Review** on the updated revision.

If a repair repeatedly fails or reintroduces a finding, reassess the root cause before trying again. If no safe in-scope solution remains, report the blocker and outstanding findings. An iteration limit never establishes success.

## Completion

The gate passes only when a full review of the unchanged final revision finds no actionable issues, no blockers remain and all required checks have passed.

Follow the shared `AGENTS.md` **Communication** rules. Report the review outcome, material fixes, validation evidence and any remaining gaps.
