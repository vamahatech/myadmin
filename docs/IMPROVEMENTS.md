# myadmin — Improvements

Fixes and enhancements to **features the console already has**. New features go in
[BACKLOG.md](BACKLOG.md); what exists is in [FEATURES.md](FEATURES.md).

*Last updated: 2026-10-18.* Priority: **P1** do soon · **P2** next · **P3** when convenient.

---

## Deploying

| # | Improvement | Why | Priority |
|---|---|---|---|
| D1 | **Add a production environment.** There's only `environment.ts`, with `localhost` API URLs and no `fileReplacements`, so a production build would call localhost. Add `environment.prod.ts` with the real URLs (vamaha-backend is `https://api.vamaha.tech/api`; Verdiq and RenewLoop to confirm), and switch it in `angular.json` | The console can't be deployed as-is | **P1** |
| D2 | Remove `scripts/inject-verdiq-env.js` (the `prebuild` hook) now that no secrets go in the bundle | Less confusion, faster builds | P3 |
| D3 | Preview deploys per pull request (Vercel), with the e2e suite run against them | See a change before it ships | P3 |

## Correctness

| # | Improvement | Why | Priority |
|---|---|---|---|
| C1 | **The Vamaha "Push notifications" page manages EMI Planner's devices** (`PushAdminService.listApps()` only returns emi-planner). Either remove it from the Vamaha sidebar or make it show Vamaha's own devices when that app has push | It's misleading | P1 |
| C2 | Hide **publish/delete** in the article editor for admins below Editor/Manager (the backend already refuses them) | Avoid buttons that only error | P2 |
| C3 | RenewLoop's "native crashes" link opens the generic Play Console. Point `crashConsoleUrl` at RenewLoop's own Android vitals page | One click to the right place | P2 |
| C4 | Verdiq's review queues and its users list load at most 200 rows and page in the browser. Add server-side paging and search to those Verdiq endpoints, then switch the pages over | Big queues would be cut off silently | P2 |
| C5 | Delete the unused `pages/apps/emi-planner/emi-articals` component (it's not routed anywhere) | Dead code | P3 |

## Consistency (one look everywhere)

| # | Improvement | Why | Priority |
|---|---|---|---|
| U1 | Move the remaining Verdiq pages (Overview, Coverage, Analytics, Additives, Double standards, Alternatives, product detail) to the shared building blocks (`app-kpi-card`, `.card-toolbar`, compact table, `app-pagination`) and drop their page-local styles | Moderation pages, Users and Products already follow the standard | P2 |
| U2 | Use `app-kpi-card` on the RenewLoop and Verdiq pages that still repeat the raw `.kpi` markup | One component, one behaviour | P3 |
| U3 | Remove the broad legacy `!important` form rules in `styles.css` | They fight component styles | P2 |
| U4 | Shrink `public/renewloop.png` (≈1 MB for a 40 px icon) | Faster first load | P2 |
| U5 | Inside an app on phones, the brand "V" and the Vamaha app icon (also a "V") sit side by side; show only one | Visual noise | P3 |
| U6 | Put **every** list filter in the URL (today: RenewLoop activity user, Verdiq products search, and the status filters that Home links set) | Links and reloads keep your view | P2 |

## Speed and data

| # | Improvement | Why | Priority |
|---|---|---|---|
| P1 | Use the `QueryCache` (`query()`) on more pages, starting with RenewLoop Users (four parallel `getUsers` calls for its cards) and the Verdiq overview | Faster back-navigation, fewer requests | P2 |
| P2 | One shared chart component (line, bar, retention grid) instead of the hand-written SVG in EMI analytics and Verdiq analytics | Same look, less code, accessible labels | P2 |

## Tests and accessibility

| # | Improvement | Why | Priority |
|---|---|---|---|
| T1 | Extend the e2e suite beyond Home and notifications: one test per app section (opens, shows its table, a Viewer sees no action buttons) | Catches permission and layout regressions | P2 |
| T2 | Unit tests for the remaining services (`AppSessionService`, interceptors, `PermissionService`) | Core logic deserves coverage | P2 |
| T3 | Keyboard and screen-reader pass over every modal and table (focus order, `aria-sort`, labels) | Usable by everyone | P3 |
| T4 | Re-check data-heavy pages with real data. Most were verified in empty and error states only | Layout surprises with long names and big numbers | P2 |
