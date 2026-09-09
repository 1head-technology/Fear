# Plum → Fear

Source review: 2026-09-05. Reviewed Plum components, routes, stores, HTTP clients, and Prostamol controllers and selected use cases. This is a source-based assessment, not a completed visual audit or live API test.

## Product baseline

Plum is a Vue 3 / Vite SPA using TypeScript, Pinia, Axios, Vue Router, Lucide, and SCSS. It has a custom component library and a desktop sidebar with dashboard, accounts, transactions, budgets, and goals. The UI uses Naru branding although the project is named Plum.

Prostamol is a Java / Spring Boot application using PostgreSQL, JPA, JWT authentication, and a hexagonal domain/use-case/adapter structure. Existing domain concepts are a useful foundation; a frontend rebuild does not require replacing this backend.

| Area | Current Plum implementation | Fear destination |
| --- | --- | --- |
| Authentication | Login/signup, persisted user and bearer token, logout | Mobile forms, validated session restoration, expired-session recovery |
| Dashboard | Account totals, budget spending, recent activity, goals; some decorative data | A focused overview with truthful amounts and a clear add-expense action |
| Accounts | List/group, create, manage/edit/delete; AccountView is empty | List → account detail → activity, with deliberate edit/delete flows |
| Transactions | List, income/expense filters, create transaction and transfer; patch/delete code exists below the list UI | Fast entry, date-grouped activity, useful filters, details and explicit edit/delete |
| Budgets | Current active budget, category lines, summaries, create/edit | Choose period, see remaining amounts, edit category allocations |
| Savings goals | Goal display; create/contribution APIs and store exist; Add goal button is unwired | Goal detail, create and contribution flows as a later completion beyond current UI parity |
| Categories | API/store and selectors; create API exists | Category selection first; management when needed |
| Settings/help | Placeholder views | Only expose destinations with real functionality |

## Findings to address during migration

1. **Real routes:** `src/views/HomeView.vue` switches components via a local string; `src/router/index.ts` only defines home/login/signup. Tabs/details need URLs, deep links, refresh persistence, and predictable browser/device Back behavior.
2. **Balance correctness:** `DashboardView.vue` uses `balanceOf(a.id) || a.initialBalance`; a real zero balance becomes the starting balance. Distinguish zero, missing, and loading values explicitly.
3. **Currency correctness:** `stores/accounts.ts` sums balances across currencies; dashboard totals are labelled with the user default currency without conversion. Goals and other views include hardcoded dollars. Group amounts by currency until a real exchange-rate contract exists. Use centralized `Intl.NumberFormat` formatting. Do not assume display formatting solves decimal arithmetic.
4. **Truthful summaries:** `MiniSparkline.vue` has fixed points. Dashboard trend and on-track claims are unconditional. Its monthly spending uses budget-line spending, which is not necessarily all expenses for the month. Define each metric and derive it from the appropriate data; omit unavailable trends.
5. **Mutation consistency:** `api/transactions.ts` imports stores, mixing transport with state updates. Transaction edits do not refresh balances/budget summaries, and the store's patch method is not exported. A successful write followed by a failed balance refresh can appear as a failed write. Separate write outcomes from refresh failures to avoid duplicate submissions.
6. **Transfer deletion:** Prostamol's `DeleteTransactionService` deletes both linked records; Plum removes only the selected local record and refreshes one account. Refresh both accounts and remove both rows, then refresh affected summaries. Treat linked transfers as one user operation.
7. **Session recovery:** `stores/session.ts` parses local storage without recovery; authentication is inferred from a stored user. HTTP 401 redirects without clearing session data. Validate restoration using `/users/me`, handle malformed storage and expiry, clear user-scoped state, and separate transport errors from navigation.
8. **Mobile information density:** fixed sidebar and multi-column dashboard/goals layouts need a new hierarchy. Shrinking these grids will not create a good phone experience. Prioritize the current task, progressive detail, and reachable actions.
9. **Accessibility:** the current modal sets focus and Escape handling but has no focus trap/restoration. Build semantic forms and dialogs with associated labels, visible focus, keyboard support, meaningful error announcements, and tested focus return.
10. **Testing baseline:** the HelloWorld unit test is commented out. Do not copy scaffolding and assume coverage. Add meaningful tests as workflows arrive, especially zero balances, currency grouping, expired sessions, transfer deletion, and mutation recovery.
11. **Loading cost:** Home loads every feature immediately; account loading adds one balance request per account. Load data for the visible journey, retain explicit loading/error/empty states, and consider a backend balance-list endpoint if scale warrants it.

## API integration map

Use controller/DTO source as the contract. Prostamol's README still documents older user-ID paths that differ from current authenticated routes. All routes below are prefixed `/api/v1`; regular user identity comes from the bearer token.

| Resource | Current routes needed by the frontend |
| --- | --- |
| Session | `POST /auth/signup`, `POST /auth/login`, `GET /users/me` |
| Accounts | `GET/POST /accounts`, `PATCH/DELETE /accounts/{id}`, `GET /accounts/{id}/balance` |
| Activity | `GET/POST /transactions`, `PATCH/DELETE /transactions/{id}`, `GET /accounts/{id}/transactions?from=&to=` |
| Transfers | `POST /transfers`, returns two linked transactions |
| Categories | `GET/POST /categories` |
| Budgets | `GET/POST /budgets`, `PATCH /budgets/{id}`, `GET /budgets/{id}/summary`, `POST /budgets/{id}/lines`, `PATCH /budgets/{id}/lines/{lineId}` |
| Goals | `GET/POST /savings-goals`, `POST /savings-goals/{id}/contributions` |

List controllers return arrays, not paginated results. Avoid building UI that assumes server search/pagination already exists. Add admin endpoints only if a separate admin product is requested.

Backend behavior to confirm before the corresponding feature:

- Recurrence fields exist, but no scheduling annotations were found in the reviewed source. Do not promise automatic recurring payments or recording.
- Savings contributions update goal progress without an account movement in `AddSavingsContributionService`. Copy must not imply that funds were transferred.
- Review transfer edit semantics, currency matching, and ownership checks end to end before exposing advanced transfer editing. Frontend validation cannot replace backend enforcement.
- Decide on an exact monetary representation at the API boundary. Preserve decimal input, avoid uncontrolled floating-point calculations, and derive balances from the backend.
- Treat ISO calendar dates as dates, not UTC instants. Derive local “today” deliberately, including at month boundaries.

## Mobile direction to design next

Working proposal, not an implemented or approved visual design:

- Four primary destinations: Home, Activity, Accounts, Plan. Plan groups budgets and goals; profile/settings can live in the header.
- A prominent, reachable Add expense action; income and transfer are explicit alternatives in that flow.
- Home answers “what do I have?”, “what have I spent?”, and “what needs attention?” in that order. Show per-currency values and explain the selected time period.
- Amount-first transaction entry with a decimal keyboard, sensible account/date defaults, clearly labelled category selection, and one save action. Preserve input after errors.
- Full-page forms for longer tasks; bottom sheets only for short choices. Device Back should dismiss transient UI before leaving the screen.
- Use a restrained palette, readable system typography, tabular money numerals, generous spacing, and at least 44px touch targets as a project target. Never rely on color alone.
- Validate 320–430px widths, larger text, keyboard-open forms, safe areas, focus order, loading, empty, offline/error, and long translated/user-entered content. Larger screens should remain usable.
- Keep financial writes online initially. A service worker/offline queue requires explicit conflict and duplicate-write behavior; it is not part of the blank scaffold.

## Small, reviewable build steps

| Step | Deliverable | Completion check |
| --- | --- | --- |
| 0 — Foundation | Blank independent Vue/Vite project with minimal CSS | Install, production build, blank mount; no Plum imports |
| 1 — UX foundation | Review phone navigation and first journey; establish tokens and a small shell; add Vue Router | Mobile layout, accessible navigation, refresh/deep links/Back work |
| 2 — Session | Axios boundary and typed login/signup calls implemented; session restore and sign-out remain | Real Prostamol round trip; validation, network failure and 401 recovery |
| 3 — Accounts | First-account onboarding, list, balances, detail, create/edit/delete | Zero and negative balances, currency separation, empty/error states |
| 4 — Activity | Add expense/income, activity list and detail, filters, transfer, edit/delete | A write updates activity, relevant balances and summaries; duplicate saves prevented |
| 5 — Overview | Real balance and period spending summaries plus recent activity | Totals reconcile with accounts/activity; no fabricated graphs or claims |
| 6 — Budgets | Budget period and category allocations, actual/remaining spending | Category and currency correctness; totals refresh after relevant writes |
| 7 — Goals | Display parity, then creation and contributions | Real goal progress; contribution wording reflects backend behavior |
| 8 — Polish | Cross-feature UX, accessibility, slow-network checks, relevant settings | Complete phone journeys; meaningful regression coverage; no dead controls |

Build and review one step at a time. Introduce shared components after concrete reuse appears. Keep API functions independent of views/state; let feature composables coordinate data and refreshes. Add dependencies for demonstrated needs rather than copying Plum's entire stack.

The next product decision is the first phone journey and navigation, followed by session implementation. The blank foundation intentionally does not lock in a visual design.
