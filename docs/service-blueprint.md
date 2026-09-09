# Fear service blueprint

**Status:** Current-state architecture with target-state recommendations  
**Date:** 2026-09-06  
**Scope:** Fear mobile web frontend, Prostamol API, PostgreSQL persistence, browser authentication, and the currently contracted personal-finance domains.

## 1. System overview

Fear is an early-stage, mobile-first personal-finance web application for people who manually track multiple accounts and currencies. Its intended outcome is a trustworthy view of what a person has, where money moves, and how plans progress without requiring several disconnected tools.

The current end-to-end service is narrower than the product contract:

- Implemented in the UI: account creation, password and passkey sign-in, session restoration, account listing, independently loaded balances, per-currency totals, appearance preference, and sign-out.
- Present in the API but not yet exposed as complete UI journeys: transactions, transfers, categories, budgets, savings goals, account editing, account deletion, and passkey management.
- Future concepts without confirmed contracts: bank synchronization, AI assistance, investment-market data, paid entitlements, and currency conversion.

The current architecture is a Vue single-page application calling a stateless Spring Boot API with bearer JWTs. Prostamol uses application services and repository ports over PostgreSQL. Browser-native WebAuthn handles passkey ceremonies.

## 2. Context and explicit assumptions

### Users

The repository supports this working definition: a person who checks and updates their finances on a phone, owns accounts in one or more currencies, and currently enters financial information manually. They need exact amounts, clear currency boundaries, and recovery from interrupted or failed network operations.

No primary research is available. Current workarounds, financial literacy, accessibility needs, connectivity patterns, and frequency of use are unknown. Emotional states are therefore not assigned in this blueprint.

### Product and business

- Platform: mobile-first web application.
- Maturity: early implementation; only the accounts journey is substantially functional after authentication.
- Business model: free core experience; an optional Pro plan is undecided.
- Public brand: undecided; “Fear” is an internal project name.
- Service channel: browser first. Human support, operational tooling, and escalation channels are not documented.

### Constraints

- Monetary values must remain decimal-safe and separated by currency unless a real conversion contract exists.
- The frontend contract is `/api/v1`; authenticated identity comes from the JWT.
- List endpoints return arrays and do not currently provide pagination or server-side search.
- Account balances are calculated from the initial balance plus all account transactions.
- Passkeys depend on a secure context, a stable relying-party ID, an allowed origin, and browser support.
- Shipping timeline, team ownership, service-level objectives, deployment topology, observability, backup policy, and incident process are unknown.

### Ethical stance

No explicit stance was documented, so this blueprint defaults to maximum user protection: minimum data collection, no fabricated financial insights, no engagement manipulation, easy sign-out and future cancellation, granular consent for future integrations, and strict ownership isolation. All Intent anti-patterns are treated as rejected.

## 3. Current service blueprint

This choreography keeps the human situation visible: someone is trying to establish and trust a manually maintained financial record, often through a phone and potentially under interruption.

| Layer | 1. Arrive or return | 2. Authenticate | 3. Enter app | 4. Review accounts | 5. Add an account | 6. Personalize or leave |
| --- | --- | --- | --- | --- | --- | --- |
| Person’s goal | Continue without repeating work | Prove identity with an available method | Reach a useful financial task | Understand balances without false aggregation | Represent another real account accurately | Control presentation or end access |
| Customer action | Opens a protected or guest route | Signs up, uses password, or chooses passkey | Lands on Home or follows a protected route | Opens Accounts and scans currency groups | Opens sheet; enters name, type, currency, and starting balance | Changes theme or signs out |
| Frontstage evidence | Session-check, recovery, sign-in, or sign-up state | Busy state, validation, passkey system prompt, success or error copy | App shell, greeting, profile link, bottom navigation | Skeletons, per-currency totals, account rows, partial-balance message, retry | Validated bottom sheet, truthful “nothing is converted” hint, completion/error state | Selected theme, identity card, sign-out action |
| Frontend orchestration | Router awaits `restoreSession()` | Pinia auth store calls auth or passkey client and stores token/user | Route guard admits authenticated user | `useAccounts()` lists accounts, then loads every balance independently | Account API creates record; local list updates; new balance loads | Theme preference persists locally; sign-out clears local session and redirects |
| Line of interaction | Browser exchanges a protected-route request with the service | Credentials or a signed WebAuthn assertion cross the boundary | JWT becomes the service identity on API requests | App exchanges account IDs and balance responses | User-supplied financial data becomes a persisted account | Local preference changes or bearer token is removed |
| Backstage action | API validates bearer token when `/users/me` runs | Auth service verifies BCrypt password or WebAuthn ceremony; JWT service issues token | Security filter extracts user ID and role | Account service lists by user; balance service loads account and transactions, then calculates | Account service verifies the user exists and saves an account | No server logout or token revocation is documented |
| Support process | Browser storage, Vue Router, Axios | WebAuthn platform/authenticator, passkey challenge store, credential store, JWT secret | Spring Security, CORS policy | JPA repositories, PostgreSQL, decimal money model | Request validation, account repository, Hibernate | Browser local storage and theme preference storage |
| Moment of truth | Returning user either resumes safely or loses confidence | First successful or failed proof of identity | First view should provide value; current Home is only a heading | Figures either reconcile with reality or undermine trust | Starting balance establishes the ledger baseline | Sign-out must actually end usable access on that device |
| Current recovery | Invalid/expired authorized request clears the local session; restoration offers retry | Password remains fallback when passkeys are unsupported; passkey failure starts a fresh attempt | Route guard redirects unauthenticated users | List failure has full retry; each balance can fail and retry independently | Form stays open and reports connection or generic submission failure | User can sign in again; already issued JWT remains valid server-side until expiry |

### Lines and seams

- **Line of interaction:** form submission, route protection, API responses, and WebAuthn prompts.
- **Line of visibility:** the person sees loading and partial-balance states, but not token expiry, balance computation, data ownership checks, database health, or retry behavior below the client.
- **Line of support:** frontend orchestration depends on API contracts; application services depend on repository adapters and PostgreSQL; passkeys additionally depend on browser, authenticator, persisted challenges, RP configuration, HTTPS, and origin matching.

## 4. Ecosystem and ownership map

| Actor or system | Current responsibility | Data handled | Ownership evidence | Unresolved boundary |
| --- | --- | --- | --- | --- |
| Person managing finances | Supplies identity and financial records; checks results | Credentials, account metadata, amounts, preferences | User-authored actions | Research, support expectations, and correction rights are undocumented |
| Browser and authenticator | Renders app, stores token, runs WebAuthn prompts | JWT, theme preference, public-key credential operations | Frontend code and browser platform | Local-storage threat model and shared-device behavior are undocumented |
| Fear frontend | Navigation, validation, visible state, decimal-string normalization, per-currency presentation | User profile and finance DTOs | `src/` | No central user-scoped finance cache exists yet; most domains are not wired to views |
| Prostamol web layer | Routes, validation, authentication principal, DTO mapping | All API requests and responses | Controllers | Ownership enforcement is inconsistent on resource-by-ID routes |
| Prostamol application services | Business rules and calculations | Accounts, transactions, budgets, goals, categories | Use-case services | Several services accept entity IDs without authenticated-user scope |
| Spring Security and JWT | Stateless authentication and role extraction | User ID, role, token signature and expiry | Security configuration | No refresh, revocation, key rotation, or server logout contract is documented |
| Passkey subsystem | Challenge issuance/consumption, credential verification and storage | Credential keys, counters, challenges, RP/origin metadata | Passkey docs and tests | Gateway rate limiting is required but not represented in this repository |
| PostgreSQL and JPA | Durable financial and credential persistence | All user and finance records | Repository adapters and configuration | Backup, restore, encryption, migrations, retention, and tenancy controls are undocumented |
| Product/engineering team | Defines experience and contracts | Product decisions and operational changes | Repository documents | Named decision owners and incident/on-call roles are unknown |
| Future bank/AI/market providers | Not integrated | Potentially sensitive financial and behavioral data | Product roadmap only | Consent, data minimization, provider failure, provenance, and deletion contracts do not exist |

## 5. Data and dependency flow

```mermaid
flowchart LR
    Person[Person on mobile web]
    Browser[Browser + Fear SPA]
    Authenticator[Device authenticator]
    Gateway[Deployment / gateway\nnot documented]
    API[Prostamol controllers]
    Security[Spring Security + JWT]
    Services[Application use cases]
    Repositories[JPA repository adapters]
    Database[(PostgreSQL)]

    Person -->|credentials, financial records, decisions| Browser
    Browser -->|WebAuthn ceremony| Authenticator
    Authenticator -->|signed assertion / attestation| Browser
    Browser -->|HTTPS JSON + bearer token| Gateway
    Gateway --> API
    API --> Security
    Security -->|authenticated user ID and role| API
    API --> Services
    Services --> Repositories
    Repositories --> Database
    Database --> Repositories
    Repositories --> Services
    Services --> API
    API -->|DTOs and errors| Browser
    Browser -->|amounts, state, and recovery choices| Person
```

The deployment gateway is shown because production needs TLS, rate limits, request limits, and operational controls, but its existence and owner are assumptions requiring confirmation.

## 6. Capability exposure

| Domain | Backend contract | Current frontend service | Structural implication |
| --- | --- | --- | --- |
| Authentication | Signup, login, current user, passkey login and management | Signup, password/passkey sign-in, restoration, sign-out; no passkey management UI | Core access works, but lifecycle and recovery are incomplete |
| Accounts | List, create, balance, update, delete | List, create, balance; no detail/edit/delete journey | Current first ledger loop is partial |
| Transactions | List, account activity, create, update, delete | API client exists; no routed activity view | Balances can change in the backend without a visible audit trail in the app |
| Transfers | Create linked transaction pair | API client exists; no UI | A transfer must remain one user operation across two account records |
| Categories | List and create | API client exists; no UI | Transaction and budget entry depend on taxonomy that users cannot manage yet |
| Budgets | List/create/update, lines, summary | Placeholder view | The backend can calculate category spending, but the service has no visible planning loop |
| Savings goals | List/create/contribute | Placeholder view | Contributions update goal progress but do not move money between accounts |
| Home | No dedicated aggregate endpoint | Heading only | There is no useful first-session or return-session overview yet |
| Investments, bank sync, AI | No confirmed contract | None | These must remain explicitly future, not implied capability |

## 7. Structural risks and fail points

### P0 — Protect financial-resource ownership before expanding UI

The authenticated surface is not consistently tenant-scoped:

- Account balance accepts an account ID without checking that it belongs to the authenticated user.
- Account transaction history accepts an account ID without an authenticated principal or ownership check.
- Budget summary accepts a budget ID without an ownership check.
- Goal contribution accepts a goal ID without an authenticated principal or ownership check.
- Transaction and transfer creation verify referenced records exist, but the inspected services do not verify that accounts and categories belong to the command’s user.

These are direct confidentiality and integrity risks for financial data. The architectural correction is to make `userId` part of every user-facing resource command/query and enforce ownership inside the application service or user-scoped repository query. Controller-only checks are easy to omit and are already inconsistent.

**Exit condition:** automated integration tests prove that User A cannot read, mutate, link, or calculate any resource owned by User B across every public user endpoint.

### P0 — Enforce monetary invariants at the domain boundary

Transactions, transfers, budget summaries, and goals all depend on currency coherence. The frontend correctly refuses to aggregate unlike currencies, but frontend validation cannot protect direct API calls.

Required invariants:

- Transaction currency equals the selected account currency.
- Transfer source and destination ownership is verified; source and destination rules for same/different currencies are explicit.
- Budget line, category spending, and summary currency behavior is explicit and tested.
- Goal contributions match goal currency.
- Amount sign, zero-value, precision, and scale rules are domain decisions, not view conventions.

### P1 — Replace the account-balance request fan-out before scale makes it visible

The current Accounts view performs one list call and then one balance call per account. Independent settlement is good graceful degradation, but latency and load grow linearly with account count.

Add an authenticated account-summary endpoint returning account identity and current balance in one user-scoped response. Preserve per-row failure reporting only if the backend can identify partial computation failures. This trades endpoint simplicity for better mobile latency and a clearer consistency boundary.

### P1 — Separate mutation success from refresh success

After any transaction, transfer, account edit, or deletion, multiple derived views may become stale: account balances, activity, budget summaries, and Home. A write that succeeds followed by a refresh that fails must not be presented as a failed write, or users may submit duplicates.

Use mutation receipts with stable IDs and explicit affected-resource metadata. Confirm the write first, then show derived data as “updating” or “couldn’t refresh” with retry. Transfer refresh must include both accounts and both linked rows.

### P1 — Define session lifecycle and shared-device behavior

The frontend persists a bearer JWT in local storage and the server has no documented refresh or revocation flow. Local sign-out removes the token from the browser, but a copied token remains valid until expiry.

Define session duration, refresh, revocation, password change effects, passkey deletion effects, key rotation, inactive-device management, and the intended posture for shared devices. Avoid implying that sign-out remotely invalidates the token until the backend supports it.

### P1 — Establish an operational recovery surface

The product has no documented support channel, admin support workflow, audit trail, monitoring contract, or incident communication path. Financial-data discrepancies are moments of truth and cannot end at “Try again.”

At minimum define:

- client and server correlation IDs;
- privacy-safe error telemetry;
- audit events for financial mutations and security changes;
- user-visible data correction and dispute paths;
- status/incident messaging for known outages;
- backup, restore, and recovery objectives.

### P2 — Make the first useful loop coherent

Home, Budgets, and Goals are navigable but largely empty. Primary navigation promises working destinations that do not yet provide outcomes. Until those journeys exist, either label them as unavailable without dead ends or narrow navigation to working capabilities.

The next coherent loop is: authenticate → add account → record transaction → see account balance and activity update → understand a truthful Home summary. Budgets and goals should follow only when their underlying activity and currency rules are stable.

## 8. Failure-state model

| Failure | Detection | Person’s current experience | Blast radius | Target recovery |
| --- | --- | --- | --- | --- |
| API unreachable | Axios network/timeout error | Contextual retry on auth/accounts | Current task | Preserve input; exponential retry for safe reads; show status path if outage is known |
| Expired or invalid JWT | Any authorized call returns 401 | Local session clears; protected route eventually redirects | All authenticated journeys | Explain session expiry, preserve safe draft data, return to original route after sign-in |
| One balance request fails | Per-account promise rejects | Row retry and partial group total | One account and its currency total | Keep other accounts usable; attach correlation ID to repeated failures |
| Account list fails | List request rejects | Whole-page error with retry | Entire Accounts view | Retry without losing navigation; offer operational status if persistent |
| Account create succeeds but balance refresh fails | Create returns, follow-up balance rejects | Account appears with balance retry | New account row | Confirm creation explicitly; never invite resubmission; retry only derived read |
| WebAuthn cancelled, expires, or mismatches | Browser or API rejects ceremony | Retry path; password remains available | Passkey attempt | Start a fresh challenge and distinguish cancellation from unsupported browser |
| Cross-user ID supplied | Ownership check is absent on some routes | Potential unauthorized disclosure or mutation | Another person’s financial data | Deny before repository mutation/read; log security event; integration-test every endpoint |
| PostgreSQL unavailable | Repository operation fails | Generic service error | Most or all data journeys | Health-based degraded mode, proactive incident message, no false success |
| Transfer partially persists | Not proven by current contract | Potential ledger mismatch | Two accounts, balances, and activity | Transactional database boundary; idempotency key; reconciliation job; user-visible recovery |
| Stale derived summaries | Mutation succeeds but dependent reads are not refreshed | Conflicting balances, activity, or budget values | Trust across multiple screens | Versioned mutation receipt, targeted invalidation, last-updated state |

## 9. Target process architecture

### Near-term sequence

1. **Secure the domain boundary.** Scope every resource operation by authenticated user and enforce monetary invariants in application services.
2. **Create a read model for the mobile overview.** Return account summaries and later truthful recent activity without N+1 requests or cross-currency aggregation.
3. **Complete the ledger loop.** Add transaction and transfer journeys with idempotent writes, auditability, and targeted refresh.
4. **Add account detail and lifecycle.** Expose activity, edit, and deliberate deletion with dependency-aware consequences.
5. **Layer planning on trusted activity.** Implement budgets and then goals with explicit semantics; a goal contribution must never imply money moved when it only updates progress.
6. **Add operational controls.** Monitoring, incident communication, audit events, backups, recovery objectives, and a correction/support path.
7. **Evaluate future integrations separately.** Bank sync, AI, investments, currency conversion, and Pro entitlements each need their own consent, provenance, failure, and deletion architecture.

### Recommended command boundary

Every authenticated finance operation should have this shape:

```text
authenticated user ID
    + validated request
    + idempotency key for retryable mutations
        → user-scoped application command/query
            → ownership + monetary invariant checks
                → transactional repository operation
                    → audit event + mutation receipt
                        → targeted read-model refresh
```

This makes the reason behind the structure explicit: authentication says who called; authorization says which resources they may touch; domain invariants say whether the operation is financially coherent; idempotency prevents duplicate effects; audit and mutation receipts make outcomes recoverable.

## 10. Decisions and non-decisions

### Recommended decisions

- Keep currencies separate until conversion rates, timestamps, provenance, and rounding rules have a real contract.
- Move ownership enforcement into every application use case or user-scoped repository query, not only controllers.
- Treat transfers as one atomic operation with two linked entries and one user-visible outcome.
- Treat account summaries as a backend read model to reduce mobile request fan-out and consistency ambiguity.
- Measure task success and data correctness before engagement. Do not optimize for time in app, notification opens, or artificial completion.
- Keep bank, AI, and market-data integrations opt-in, purpose-specific, and revocable.

### Explicit non-decisions

- No public product name, Pro boundary, conversion provider, bank-data provider, AI provider, investment instrument model, or support channel is chosen.
- No claim is made that the service is offline-capable, installable, regulated as a financial institution, or suitable for authoritative accounting.
- No pagination, search, recurring-transaction scheduler, notification system, or multi-user/household model is assumed.

## 11. Pending questions

1. Who is the primary behavioral segment for the first release: daily expense tracker, multi-account balance checker, budget planner, or another group?
2. What do people use today, and which reconciliation failures make them distrust those tools?
3. Which countries will launch first, and which privacy, consumer-finance, accessibility, and data-residency obligations apply?
4. Who owns frontend, API, security, database operations, support, and incident response? Who has final decision authority?
5. What are the uptime, latency, backup, restore, and data-loss objectives?
6. Should deletion be reversible, and what retention or audit obligations constrain it?
7. What is the session policy across shared devices, stolen devices, password changes, and passkey removal?
8. Are recurring transactions only descriptive today, or is a scheduler expected to materialize future entries?
9. What exact user action should a goal contribution represent if it does not move funds?
10. What evidence and threshold will justify adding bank sync, currency conversion, AI assistance, investments, or paid entitlements?

## 12. Evidence base

- `PRODUCT.md` — product purpose, users, scope, business assumptions, and known unknowns.
- `DESIGN.md` — mobile-first financial hierarchy and currency-boundary rules.
- `docs/rebuild-plan.md` — migration findings, backend contract map, and staged roadmap.
- Fear router, auth store, API clients, views, and account composable — implemented frontend behavior.
- Prostamol controllers, application services, security configuration, passkey documentation, domain models, and repositories — backend behavior and dependencies.

This is a repository-derived blueprint, not validated service research. The highest-risk assumptions should be tested with stakeholder interviews, production architecture review, support evidence, security testing, and primary user research before the target state is treated as committed architecture.
