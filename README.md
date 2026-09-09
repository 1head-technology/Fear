# Fear

A blank Vue 3 / Vite foundation for a mobile-first money management application backed by Prostamol.

## Production deployment

Fear is packaged as a Docker image with Nginx serving the Vite build. The production Nginx configuration sends `/api/v1` requests to Prostamol on the VPS at `host.docker.internal:8080` and serves the Vue application's history routes through `index.html`.

Build and run it locally with Docker Compose:

```sh
docker compose -f docker-compose.production.yml up --build
```

The container listens on port 80. Set `FEAR_HTTP_PORT` when another service owns that port, for example `FEAR_HTTP_PORT=8081 docker compose -f docker-compose.production.yml up -d --build`.

The GitHub Actions workflow in `.github/workflows/deploy.yml` verifies the project, uploads Fear to the VPS, and rebuilds it whenever `main` receives a push. Configure these repository secrets before the first deployment:

- `DEPLOY_HOST`: VPS hostname or IP address.
- `DEPLOY_USER`: SSH user with permission to run Docker.
- `DEPLOY_SSH_KEY`: private Ed25519 key whose public key is in the user's `~/.ssh/authorized_keys`.
- `DEPLOY_KNOWN_HOSTS`: the pinned host key line for the VPS, generated with `ssh-keyscan -H your-domain-or-ip`.
- `DEPLOY_PATH`: absolute directory for Fear on the VPS, such as `/opt/naru/fear`.

The VPS must have Docker Engine and the Docker Compose plugin installed. Prostamol must be running on the VPS port 8080, and the public reverse proxy or firewall must send the frontend traffic to the Fear container. If the old Plum container is currently bound to the same host port, stop it once before the first Fear deployment or choose a free `FEAR_HTTP_PORT` and point the existing reverse proxy to that port.

## Run

Use Node 20.19+ or 22.12+ (see the package engine range).

```sh
npm ci
npm run dev
```

The sign-up page establishes a persistent session. When a saved token exists, startup requests `/users/me` to restore the signed-in user.

```sh
npm run type-check
npm run build
npm run preview
```

`npm run build` runs vue-tsc before bundling; `npm run dev` transpiles TypeScript without type checking. The shared tsconfig covers application code, Vue components, and Vite configuration.

To test from a phone on the same trusted network, run `npm run dev -- --host 0.0.0.0` and open the network URL printed by Vite.

## Starting decisions

- TypeScript with strict checking, Vue single-file components, and plain CSS form the foundation. Use `<script setup lang="ts">` when adding component logic.
- Axios provides the shared HTTP boundary. No router, state library, UI kit, icon package, CSS preprocessor, test framework, PWA plugin, or native wrapper yet.
- Add Vue Router when implementing navigation; do not recreate a router to save one dependency. Keep API calls independent of views and state; use feature-local composables for coordination.
- Mobile web is the initial target. Installability, offline writes, push notifications, and native packaging are separate product decisions.
- This directory is self-contained and does not import from Plum or Prostamol.

Read [the project analysis and phased roadmap](docs/rebuild-plan.md) before implementing the first feature.

Official references: [Vue quick start](https://vuejs.org/guide/quick-start.html) and [Vite guide](https://vite.dev/guide/).

## Themes

See [the theme contract and mode API](docs/themes.md) for seeded OKLCH palettes, semantic tokens, and system/light/dark preference support. No visible theme controls are included.

## Authentication API

Import `authApi` and its request/response types from `src/api`. `authApi.signup({ name, email, password, defaultCurrency })` posts to `/auth/signup`; `authApi.login({ email, password })` posts to `/auth/login`. Both resolve to `{ token, user }`. `authApi.me()` fetches the current user from `/users/me`. These API helpers do not establish sessions themselves.

The Pinia auth store saves the sign-up token under `fear.auth.token` in localStorage and keeps user details in memory. Startup restores the user before showing the signed-in view. Loading and retry states cover restoration; network errors and server failures retain the saved token. If localStorage is unavailable, sign-up still establishes an in-memory session.

The shared HTTP client automatically adds the current bearer token to relative backend requests while preserving explicitly supplied authorization headers. A `401` for the current token clears the session; stale-token failures and `403` responses do not. There is no automatic token refresh or logout UI.

The shared Axios instance uses `VITE_API_BASE_URL`, defaulting to `/api/v1`, and a 15-second timeout. Vite runs at `http://localhost:3000` and proxies `/api/v1` to `http://localhost:8080` during development. It fails if port 3000 is occupied instead of switching origins. See `.env.example`; production hosting must route `/api/v1` to Prostamol or supply its public API URL at build time. A cross-origin backend must allow the frontend origin through CORS.

Request failures reject with `ApiError`: `status` is the HTTP status (or `0` without a response), `message` uses the backend message when available, `code` preserves the Axios error code, and `cause` preserves the original error. Cancellation and non-Axios errors pass through unchanged. There are no automatic retries or 401 redirects.

Prostamol's auth response uses a safe `UserResponse` DTO containing `id`, `email`, `name`, `defaultCurrency`, and `role`; password hashes are not returned.

## Accounts, transactions, and categories API

Import `accountsApi`, `transactionsApi`, `categoriesApi`, and their request/response types from `src/api`. All three modules are pure transport: they perform one request each, return the parsed body, and never touch stores or views. Coordination — refreshing a balance after a write, removing both rows of a transfer — belongs to feature composables.

`accountsApi` covers `list()`, `create(payload)`, `balance(accountId)`, `update(accountId, payload)`, and `delete(accountId)` against `/accounts`. `transactionsApi` covers `list()`, `byAccount(accountId, range?)`, `record(payload)`, `transfer(payload)`, `update(transactionId, payload)`, and `delete(transactionId)` against `/transactions`, `/transfers`, and `/accounts/{id}/transactions`. Every method takes an optional trailing `AbortSignal`. The bearer token is added by the shared client, so no method takes a token.

`categoriesApi` covers `list()` and `create(payload)` against `/categories`; the backend exposes no update or delete. A category is either a shared system category or one of the signed-in user's own, and `list()` returns both in a single collection — system entries first, each with `userId: null` and `system: true`. Treat a null owner as "built in", not as missing data. Recording a transaction requires a `categoryId`, so categories are a prerequisite for the transaction entry flow; transfers carry no category.

Monetary values are `string` in TypeScript. The backend sends `BigDecimal` as a JSON number, so the modules convert amounts to decimal strings at the boundary and keep them out of floating-point arithmetic. This round-trips exactly for realistic amounts but does not preserve trailing zeros: `1250.00` arrives as `1250` and formats through `Intl.NumberFormat`, not through the raw string. Requests send the decimal string, which the backend converts to `BigDecimal` without passing through a float.

Format amounts for display with `formatMoney(amount, currency, options?)` from `src/utils/money.ts` rather than calling `Intl.NumberFormat` inline, so every screen renders money the same way. It takes the decimal string straight from the API: `Intl.NumberFormat` accepts strings and preserves precision a number would lose, and the currency decides the fraction digits, so never hardcode two. Formatters are cached per locale and currency, which matters when rendering long activity lists. Pass `signDisplay` for movements that should show an explicit `+`; pass `locale` to override the browser's languages, which tests do for determinism.

The formatter refuses what it cannot render truthfully. An empty string, an unparseable value, or a non-finite number throws a `TypeError` instead of silently displaying `0.00` or `NaN` — so a missing or still-loading amount must be handled by the caller before formatting, never passed through. Negative zero renders as a plain zero. Note that the output separates symbol and digits with a non-breaking space for some currencies, which matters when asserting on formatted text. Formatting is presentation only: it does not make float arithmetic safe, so amounts must not be summed as numbers, and totals across different currencies must stay grouped by currency until a real exchange-rate contract exists.

Several backend rules are encoded in the types rather than left to callers. `RecordTransactionRequest` accepts only `INCOME` or `EXPENSE` — transfers must go through `transfer()`, which creates two linked rows — requires a `categoryId`, and requires `recurrenceFrequency` exactly when `recurring` is `true`. `byAccount` takes a range of both `from` and `to` or neither, because the backend ignores a half-open range and silently returns the full history. Amounts are always positive; direction comes from `type`. Dates are calendar dates (`2026-04-15`), not instants.

List endpoints return bare arrays with no pagination and no defined ordering, so callers sort client-side. The backend returns no `404`: a missing or non-owned record is a `400` with a message such as `Account not found: <id>`, and only account `PATCH`/`DELETE` return `403`. Failures reject with `ApiError` as described above.

Run the API tests, which stub the Axios adapter rather than the network:

```sh
npm test
```

## Passkeys

The passkey API and browser flows match Prostamol's `PasskeyController` and [backend passkey contract](../Prostamol/docs/passkeys.md). Sign-in and settings screens are still to be built; nothing prompts on startup.

```ts
import { isPasskeySupported, registerPasskey, signInWithPasskey } from "./src/auth";
import { passkeyApi } from "./src/api";

const supported = isPasskeySupported();
// Call from an explicit user action when supported.
const session = await signInWithPasskey();
const passkey = await registerPasskey(session.token, "My phone");
const passkeys = await passkeyApi.list(session.token);
await passkeyApi.delete(session.token, passkey.id);
```

`signInWithPasskey()` requests `/auth/passkeys/options`, opens the browser credential picker, and posts `{ requestId, credential }` to `/auth/passkeys/verify`. It needs no email and returns the same `{ token, user }` as password login. `registerPasskey(token, name)` requests `/passkeys/register/options`, creates a credential, and posts `{ requestId, name, credential }` to `/passkeys/register/verify`. Registration requires an existing authenticated account and a name of 1–100 characters. Management requests use a bearer token supplied per call; these helpers do not store tokens or establish application session state.

Both flows accept an optional final `AbortSignal`, propagated through HTTP requests and the browser prompt. Cancel on unmount/sign-out, prevent duplicate submissions in the calling UI, and handle browser `DOMException` errors separately from `ApiError`. `NotAllowedError` can mean dismissal, timeout, or an unavailable credential; offer a retry or password sign-in. Each retry starts with fresh server options. Verification is never automatically retried.

Support requires the native WebAuthn JSON methods (`parseCreationOptionsFromJSON`, `parseRequestOptionsFromJSON`, and `toJSON`). Older browsers without them report unsupported. See [MDN's native JSON conversion documentation](https://developer.mozilla.org/en-US/docs/Web/API/PublicKeyCredential/parseCreationOptionsFromJSON_static). Use HTTPS or localhost, and configure Prostamol's relying-party ID and allowed origins for the **frontend** host/origin. Plain HTTP on a LAN IP is not sufficient for phone passkey testing.

Run the focused browser-adapter tests with Node 22.6+:

```sh
node --experimental-strip-types --test tests/passkey.test.mjs
```

These tests mock the browser credential API. Live registration/sign-in, origin validation, and backend signature verification still require integration testing with Prostamol and a real or virtual authenticator.

For local development, the backend defaults `PASSKEY_RP_ID=localhost` and `PASSKEY_ORIGINS=http://localhost:3000` match Vite's fixed origin. If you override the frontend port or host, update `PASSKEY_ORIGINS` in the backend to match; the API proxy does not change the browser's WebAuthn origin. Pending challenges expire after five minutes, and failed verification consumes them. A verification 401 requires starting again, not resubmitting the credential. Deleting a passkey revokes future use on the server but does not sign out existing sessions or remove it from the password manager.
