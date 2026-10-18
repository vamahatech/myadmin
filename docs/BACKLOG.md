# myadmin — Backlog

**New** features we plan for the console. Fixes to existing features are in
[IMPROVEMENTS.md](IMPROVEMENTS.md); what exists is in [FEATURES.md](FEATURES.md).

*Last updated: 2026-10-18.* Roughly in build order. The backend side of many items is in
`vamaha-backend/docs/BACKLOG.md`.

---

## Next up

### M1. Unified inbox
- **What:** one triage screen for every queue across apps:
  - Vamaha and EMI feedback
  - Verdiq submissions, reports, feedback and ingest
  - RenewLoop feedback
- **How it works:**
  - a list on the left, details on the right
  - filters by app, type, status and age
  - **assign to an admin**, **snooze**, bulk resolve
  - keyboard shortcuts: `j`/`k` to move, `e` to resolve, `a` to assign
- **The existing per-app pages** stay, as filtered views.
- **Inspired by:** Intercom and Linear inboxes.

### M2. One Errors page for every app
- **What:** promote RenewLoop's error-issue table and triage panel to a shared page. It then works
  for EMI Planner, Vamaha and Verdiq once their backends record errors (backend BACKLOG B2/B3).
  Native crashes keep linking to Play Console.

### M3. Console error reporting
- **What:** a global Angular `ErrorHandler` plus an interceptor that report the console's own
  crashes and failed API calls to vamaha-backend's error tracking. The console eats its own dog
  food.

---

## Understanding usage

### M4. Users & growth module
- **What:** for each app:
  - daily, weekly and monthly active users
  - **stickiness**
  - a **weekly retention grid**
  - one funnel per app with drop-off between steps
- **Charts:** built on one shared chart component (IMPROVEMENTS P2).
- **Inspired by:** PostHog and Amplitude.

### M5. Release health
- **What:** per app version, its adoption, error rate and crash-free sessions, so you can see
  whether a release made things worse.

---

## Acting safely

### M6. Cross-app audit page
- **What:** one searchable timeline of every admin action across Vamaha, Verdiq and RenewLoop (all
  name the real admin now), with filters and CSV export.

### M7. User support panel
- **What:** a shared user-detail panel with:
  - suspend / reactivate (reason required)
  - force sign-out
  - resend verification
  - export the user's data
  - delete with type-to-confirm

  All audited, Manager only.

### M8. Feature flags
- **What:**
  - a page per app to turn features on or off and roll them out to a percentage of users
  - a kill switch
  - a history of changes

### M9. Exports and saved views
- **What:** a CSV button on every table. Save a set of filters as a named view and share its link.

### M10. Two-person approval
- **What:** risky actions (broadcast to all users, bulk delete) wait in the inbox for a second
  admin's approval.

---

## Notifications

### M11. Notification controls
- **What:**
  - **quiet hours** (no warning pushes at night)
  - **mute** an app or a single alert for a while
  - a daily or weekly **digest email** option
  - custom alert rules ("tell me if EMI installs drop 30%")

### M12. Live bell
- **What:** new alerts appear instantly (server-sent events) instead of within 30 seconds.

---

## Account security

### M13. Two-factor sign-in
- **What:** authenticator-app codes with recovery codes; required for superadmins.

### M14. Active sessions
- **What:** see where you're signed in and "sign out everywhere".

---

## Nice to have

### M15. Personal Home
- **What:** reorder apps or pin the KPIs you care about on Home.

### M16. "View as" (superadmin)
- **What:** preview the console as another admin's permissions would show it, read-only.
