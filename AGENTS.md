<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

<!-- BEGIN:blueprint-rule -->

## Project rule: ALWAYS update blueprint.txt for EVERY change

**MANDATORY — no exceptions.** Every change in this project (code, UI, config, packages, commands, env var names, database, architecture, docs, bug/error fixes — even small or docs-only changes) MUST update `blueprint.txt` in the SAME change, before the work is reported as done. Never finish a task that changed the project without updating `blueprint.txt`; never leave a blueprint update for "later".

At the start of work, read the whole `blueprint.txt` (CURRENT SNAPSHOT + active errors + next step). For every change, do a WHOLE-BLUEPRINT REFRESH in the same change — do not just append lines (append-only creates repeated/stale lines):

- Rewrite the affected sections cleanly: replace stale lines, delete duplicates, keep each fact in ONE canonical place (snapshot = current truth; change log = only what changed, one short entry per change, newest first; errors log = real errors only).
- Record any error/fix in the `ERRORS & FIXES LOG` section: exact error message, file, cause, fix.
- Keep the `CURRENT SNAPSHOT` section current (tech stack, COMPLETE FILE ANALYSIS, routes/API, DB, commands, architecture flow, feature trace, status, next step, `Last updated`).
- Before reporting done, verify the whole file has no stale or repeated lines for the changed area.
- Follow the `GENERAL PROJECT ANALYSIS & LEARNING PROMPT` at the top of `blueprint.txt` as the default mode when explaining or analysing the project.
- Never write secrets (`MONGODB_URI`, passwords, tokens, personal data) into `blueprint.txt`; mention file paths and variable names only.

<!-- END:blueprint-rule -->
