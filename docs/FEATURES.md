# myadmin — Features

What the studio admin console does today, in plain English.

*Last updated: 2026-10-18.* Future work: [BACKLOG.md](BACKLOG.md). Changes to what's here:
[IMPROVEMENTS.md](IMPROVEMENTS.md). How we build monitoring pages:
[standards/monitoring-standard.md](standards/monitoring-standard.md) and
[standards/development-rules.md](standards/development-rules.md).

---

## At a glance

myadmin is **one console for every Vamaha app**: Vamaha (the website), EMI Planner, Verdiq and
RenewLoop.
- **One sign-in.** It talks to:
  - **vamaha-backend** for accounts, permissions, articles, push, analytics, health, the overview
    and alerts
  - **Verdiq's and RenewLoop's own backends** through a per-admin session that vamaha-backend issues
- **Each admin sees only the apps and modules they're allowed to**, and only the buttons their
  role allows.

**Tech:**
- Angular 21: standalone components, signals, lazy-loaded pages
- Tailwind plus a small CSS component layer
- Vitest unit tests and Playwright end-to-end tests
- installable as a web app (PWA) for push notifications
- runs locally on port `7777`

---

## 1. Signing in and your account

- **Sign in** with email and password.
  - If you opened a link while signed out (e.g. from an alert email), you land on that page after
    signing in.
  - Only links within the console are allowed.
- **Forgot password:** request a reset link by email (valid 30 minutes).
- **Accept an invite:** the link in your invite email (valid 48 hours) lets you set your password.
- **Settings › Account:**
  - your name, email and role
  - **your access** (which apps, which role, which modules)
  - **change password**: other sessions are signed out
  - **appearance** (light, dark or follow the system)
- Signing out, or a different admin signing in on the same browser, clears every cached app
  session and all cached data.

---

## 2. Home: the command center

The first screen after signing in. It refreshes every minute while open.

- **Greeting** and when the data was last updated, plus a Refresh button.
- **Service health:** one card per backend you can see.
  - status: Operational, Degraded, Down or No data
  - a **24-hour uptime strip** (one bar per hour)
  - uptime over 24 hours and 7 days, and p95 latency
  - the latest incident ("Failing since 1:27 AM · HTTP 503")
- **Needs attention:** one list across all your apps, most severe first. Examples:
  - "1 resolved error came back"
  - "2 submissions waiting more than 2 days"
  - "3 testers inactive for 14+ days"

  Each row opens the exact page **with the right filter already applied**.
- **Each app's key numbers** (KPI cards):
  - The change against the previous period, when it's comparable (e.g. "+7.9%").
  - Clicking a card opens the list behind the number.
  - An app that can't be reached shows a clear error instead of breaking the page.
- **All applications:** the app directory, with a status dot from the health checks.

---

## 3. Notifications and alerts

- **Bell** in the header on every page:
  - unread count, and a panel of recent alerts
  - opening one marks it read and goes to its page
  - "Mark all read"
  - updates every 30 seconds while the tab is visible
- **Settings › Notifications:**
  - **Email:** on or off, and "critical only" vs "critical and warnings".
  - **Push:** on or off, with the same minimum.
  - **Turn on push for this device:** asks the browser for permission and registers the device.
    - On iPhone or iPad it explains to **Add to Home Screen** first (iOS 16.4+).
    - If the server has no push keys yet, it says so.
  - **Your devices:** where push is on, with when each was last used; remove any.
  - **Send test:** sends a test over every channel that's on.
- **Installable console:** a manifest and icons let you install it like an app. A tiny service
  worker shows push notifications and opens the right page when tapped. It caches nothing, so you
  always run the latest console.
- **`/go` links:** alert emails and pushes open `/go?app=…&module=…`, which finds the right page.

*Alerts are decided by vamaha-backend (outages and critical/warning attention items; see its FEATURES.md › Alerts).*

---

## 4. Admins and permissions (superadmins only)

- **Settings › Admins & permissions:**
  - list of admins with their role, apps, status and last sign-in
  - **invite** someone by email, choosing per app: **None / Viewer / Editor / Manager** plus
    optional **module ticks**
  - edit someone's access, resend an invite, send a password-reset link, deactivate or reactivate
  - **Audit** tab: who changed what, and when
- **What the roles mean everywhere:**
  - **Viewer** reads.
  - **Editor** also creates, edits and triages.
  - **Manager** also sends notifications, deletes and exports.

---

## 5. Shell and navigation

- **App switcher** in the header, and a **sidebar** per app showing only modules you can open.
- **Breadcrumbs** on every page (App › Module › Page).
- **Command palette** (`Ctrl K` / `⌘ K`): jump to any app or page you can open, or run actions
  (new article, settings, switch theme, admins).
- **Guards:** opening an app or module you don't have sends you back with a message, and the
  backend refuses it too.
- **Layout:**
  - edge to edge, with no centred narrow columns
  - works at phone width: tables scroll inside their card, panels fit the screen

---

## 6. Vamaha (website content)

- **Articles:**
  - list with status filters (All, Published, Drafts, In review) and their counts, plus search
  - opens pre-filtered from Home links
- **New article:**
  - **write it yourself**, or
  - **generate a first draft with AI** from source links (it cites the sources)

  Either way it starts as a draft.
- **Article editor:**
  - Markdown body with preview
  - optional **Telugu** title, excerpt and body (for EMI Planner's Learn feed)
  - category and sources
  - a **publish panel** with SEO title and description and a FAQ
  - review flow: Draft → In review → Published. **Publishing rebuilds the website** automatically.
- **Push notifications:** the push console (see 7). Today it manages EMI Planner's devices; see
  IMPROVEMENTS.

---

## 7. EMI Planner (mobile app)

- **Usage analytics** with three tabs:
  - **Overview:**
    - events and unique installs vs the previous period, with change %
    - events per install
    - sparklines and anomaly flags
  - **Features:** which features people use most.
  - **Funnels:** how many people go from one step to the next.
- **Push & retention:**
  - registered devices
  - **broadcast** a message to everyone (Manager)
  - the daily "we miss you" job's run history, and **run it now**
  - whether Firebase is configured
- **Feedback:** messages sent from the app, with status (New, Read, Archived).

---

## 8. Verdiq (child food-safety app)

| Page | What you do there |
|---|---|
| **Overview** | Live data-health snapshot: products, additives, verdicts, users, categories |
| **Coverage & gaps** | **Target list** tab (default): the baby-aisle products parents buy, paste a store-walk sheet, live status per product (covered / needs a verdict / no ingredients / not in catalog), 30-day demand, next step and **Score now**; coverage % overall, must-haves and by category. **Catalog gaps** tab: what's missing before the app can rely on cached data |
| **Analytics** | Scan activity: scans per day, cache hits, most-scanned and not-found barcodes |
| **Products** | Search the catalog by any field; filter to "missing nutrition"; add, edit, delete (type-to-confirm) |
| **Additives (INS)** | The decode table behind additive warnings |
| **Double standards** | India-vs-abroad recipe pairs; only verified pairs reach the app |
| **Alternatives** | Homemade swaps and cleaner packaged picks for flagged products |
| **Verdict review** | Every cached verdict with reason, citation, flags and additives; **recompute** or **override** (logged). **Label changes** tab (`?tab=labels`): possible new recipes, catalog vs new label, Accept (re-score) / Dismiss; Export eval set |
| **Submissions** | Parent-submitted products with label photos; editable label text and the **AI reading as editable fields** (corrections stored beside the AI's, both age bands scored on approve); "New recipe?" and "Parent edited the camera text" flags; **approve** or **reject** with a note |
| **Reports** | Parent-reported data problems; mark valid or reject; jump to the product to fix it |
| **Feedback** | General feedback from the app; mark read; reply by email |
| **Ingest review** | Scraped e-commerce leads; check the source, attach the barcode, approve into the catalog |
| **Users & testers** | Users, child age bands and the closed-test watchlist (inactive testers); create users, make/remove admin, delete |
| **Recognition** | Tabs (`?tab=`): **Overview** (approval rate, review queue + oldest + trusted pending, share of active parents contributing, Founding Parent places left, weekly submitted-vs-approved chart and funnel table with median review time, holders per badge level, approvals from Label Detectives, card shares); **Contributors** (internal thank-you list: verified, pending, checks by others, reports, badges, Trusted; Review + Thank-by-email); **Recent awards**. Read-only — badges come from rules |
| **Notifications** | Tabs (`?tab=`): **KPIs** (push reach, delivery, per-category open / scan-within-24h / opt-out-within-24h, sends per parent per week, cap hits, daily sent vs opened); **History** (every queued/sent/suppressed push, filter by status, category, email; row → parent's devices, prefs, last 50); **Campaigns** (weekly tips, announcements, recalls in en/hi/te; audience size; test to self; schedule needs Manager); **Jobs** (cron health, run history, Run now needs Manager) |

All the list pages share one layout:
- **summary cards** at the top
- a **toolbar** with dropdown filters and search
- a **compact table** with numbered paging
- a **review panel** that opens when you click a row

---

## 9. RenewLoop (subscription-renewal app)

| Page | What you do there |
|---|---|
| **Users** | Summary cards (total, subscribed, new in 30 days vs the 30 before, no subscription); filter, search, sort; a detail panel per user (devices, sign-ins, email verified); select users to notify |
| **Activity** | The activity log (sign-ins, subscription changes, admin actions) with device labels and no IP. **Focus on one user** (`?userId=`), which survives a reload and can be shared |
| **Feedback** | The in-app feedback inbox; triage New → Investigating → Resolved / Closed with an internal note; reply by email; jump to that user's activity |
| **Errors** | Error *issues* (grouped, with counts, versions and affected users); "came back" flags; triage with a note; link to Play Console for native crashes |
| **Notifications** | Send a push to every user or to chosen users |

---

## 10. Under the hood

- **App registry** (`core/models/app-registry.model.ts`): one place lists every app with its icon,
  route and sidebar modules. The sidebar, command palette, permission guards and admin editor all
  read it, so adding a module means one edit.
- **Permissions in the UI:** `PermissionService` (`can(app, module, level)`) hides what the
  backend would refuse anyway.
- **Data cache** (`core/data/query-cache.ts`): parallel requests share one call, fresh data comes
  from memory, and it's cleared on sign-out.
- **Shared building blocks:**
  - KPI card, pagination, empty states and skeletons
  - modal, confirm dialogs (including type-to-confirm), toasts
  - push composer and console
  - icons (no icon library)
- **Tests:**
  - `npx ng test --watch=false`: unit tests
  - `npm run e2e`: Playwright with every API mocked, desktop and phone
  - both run in CI (`.github/workflows/ci.yml`)
