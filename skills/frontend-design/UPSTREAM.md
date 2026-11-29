# Upstream source

- Source: [google-gemini/demolab](https://github.com/google-gemini/demolab/tree/dbb8bb45b23a2bd19c61223559b1e2ba84c18089/skills/gemini-frontend-design), `skills/gemini-frontend-design/SKILL.md`.
- Revision: `dbb8bb45b23a2bd19c61223559b1e2ba84c18089` (2026-11-10).
- Adapted on: 2026-11-29.
- License: [Apache-2.0](LICENSE).

Adapted locally for cross-agent use:

- Renamed the skill from `gemini-frontend-design` to `frontend-design` and removed vendor-specific frontmatter metadata and title branding.
- Replaced the `generate_image` tool reference and quoted aspect-ratio literals with generic image-generation guidance that works across harnesses.
- Generalized model-specific wording and added explicit reporting when browser or screenshot tools are unavailable, plus re-verification after visual fixes.

Shared and repository instructions continue to govern package commands, dependencies, and required validation when applying this skill.

To update, review upstream changes from the linked source, re-apply the cross-agent adaptations above, update this record, run the completion gate, then run `./sync_config.sh` and `./scripts/verify.sh`.
