# Gateway integration
- [x] Add plain alphanumeric keys with backward-compatible authentication and tests.
- [x] Provide authenticated public payment endpoints and response alias.
- [x] Show gateway name/URLs in Brands, Developers and Docs, with secure Lovable prompt and server-only snippets.
- [x] Verify final mobile layout and authenticated API create/read; all 19 tests passed.
# Isolated owner administration
- [x] Add separate owner password login and encrypted, revocable admin sessions with rate limiting.
- [x] Build overview, users, brands, transactions, devices, numbers, keys, settings and audit views.
- [x] Enforce merchant/brand suspension across payment entry points; publish Telegram support settings.
- [x] Verify access denial, admin operations, layout and tests; 34 tests passed, desktop/mobile and real owner login verified.

# Brand refresh
- [x] Replace site display names and integration-guide branding with AUTO PAY without changing service URLs or merchant-owned brand data.
- [x] Generate a matching logo and browser favicon.
- [x] Verify the refreshed branding on desktop, mobile, owner login and the signed-in merchant dashboard; all 34 regression tests passed.

# Plans, wallet deposits and payment review
- [x] Add transactional subscription wallets, plans, expiry/limits, free passes and enforcement.
- [x] Add AUTO PAY deposit checkout, owner number/device settings, automatic and manual wallet credit.
- [x] Build merchant Plans/My Plan/Add Funds and owner plan/deposit/access controls.
- [x] Add secure manual payment review and a retained 500-event log.
- [x] Verify authenticated flows, financial/replay rules and responsive views; commit changes.
- [x] Allow owner-configured unlimited brand/device limits; keep budget-based starter defaults.

Verification: 43 unit/regression tests passed; 2 opt-in database integration tests passed. Temporary merchant deposit/manual approval/purchase, auto-credit/replay, expiry/renewal, capacity, free-pass and owner catalogue editing verified; desktop and mobile checked. Actual phone notifications and published-site rollout are not exercised.

# Deposit isolation and checkout feedback
- [x] Isolate owner deposit numbers/devices from all merchant accounts.
- [x] Bound TrxID waiting with retry feedback while preserving automatic matching.
- [x] Verify isolation and checkout flows, run tests and commit.

Verification: 45 regression tests and the opt-in deposit isolation test passed. Owner portal number/device creation, signed-in deposit checkout, 15-second no-match popup, corrected reference completion (~3 seconds), single wallet credit and mobile success verified. Temporary fixtures removed; owner must configure actual deposit numbers/device in the now-empty dedicated gateway. Physical phone delivery and published deployment are not verified.
