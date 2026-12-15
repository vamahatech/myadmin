# AGENTS.md — Vamaha Studio console (myadmin, Angular)

Instructions for OpenAI Codex and any other coding agent. Claude Code reads `CLAUDE.md`;
this file points you at the same rules so both tools follow one source of truth.

## Read first
- `CLAUDE.md` — shared shell + design system for Vamaha, EMI Planner, Verdiq and RenewLoop admin
  features. Follow it as if it were written here.
- Monitoring standard for every app's admin pages: `docs/standards/monitoring-standard.md` and
  `docs/standards/development-rules.md`.
- Vamaha workspace rules: each project documents itself in `docs/FEATURES.md` (what is built),
  `docs/IMPROVEMENTS.md` and `docs/BACKLOG.md`. Update FEATURES.md in the same change and move
  finished items out of the other two. Layouts are edge to edge — no centered max-width shells.

## Never
- Read, print, copy or commit secrets: `.env*`, anything under `keys/`,
  `*firebase-adminsdk*.json`, service-account JSON, `*.pem`, `*.p12`, `*.jks`, `*.keystore`.
  Use `.env.example` (if present) to learn variable names — never ask for real values.
- Point the console at production backends while testing.
- Add a dependency without naming it (and why) in the PR description.
- Touch files outside the folders the task names.
- Commit to `main` directly. Work on a `codex/<short-task-name>` branch off `main` and open a PR.

## Commands
- Build: `npm run build` (prebuild runs `scripts/inject-verdiq-env.js`)
- Unit tests: `npm test`
- E2E: `npm run e2e` (Playwright; optional, say if skipped)

## Done when
- The checks above pass. Say which ones you ran; paste any failure verbatim — don't hide it.
- Docs are updated in the same change if behaviour changed (see the doc rules in the files above).
- The PR description says: what changed, why, what you deliberately did not change, open questions.
- If the task is unclear or needs a design decision, stop and ask in the PR instead of guessing.
