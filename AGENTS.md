<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Gateway integration metadata and the secret-free Lovable prompt live in one shared module; client API keys stay server-side in consuming sites so copied guides cannot expose credentials.
- External payment create/verify routes use `/api/public/v1/payments` with the same server handlers as legacy `/api/v1/payments`; key mode and brand scope come from database rows, not key prefixes, to preserve old keys while allowing plain keys.
- Payment matching runs in the `try_match_payment` SQL function (row locks + single transaction) so replays and double-matches are impossible; server code only calls it and then fires the webhook.
- Public money paths (checkout server fns, `/api/v1/*` routes) use `supabaseAdmin` loaded inside handlers and authenticate via hashed API keys / device secrets; never return merchant_id or internal ids from them.
- SMS parsing lives in `src/lib/sms-parser.ts` (pure, unit-tested); raw SMS bodies are never stored — only extracted fields.
- Test-mode payments only match simulated notifications; live payments only match real device notifications.
- Brands own API keys (`api_keys.brand_id`); payments created with a brand key get `brand_id` and a `/c/<brand-slug>/<payment_id>` checkout URL. Why: one merchant runs many client sites.
- Number picking prefers the brand's own `payment_numbers`, then the merchant's shared (null `brand_id`) ones. Why: clients can bring their own wallets without losing fallback.
- Brand custom CSS is injected on checkout with `<` stripped; brand custom JS is stored but never executed. Why: checkout shares an origin with the dashboard session.
- Dashboard uses the `.dark` navy/green tokens by default (toggle saved in localStorage); checkout uses `--checkout-*` tokens and the Hind Siliguri font.

## Android app
- Android reader source is in `android/` (plain Java, no Gradle); `android/build.sh` rebuilds `public/downloads/white-dragon-pay.apk` using aapt2/r8/apksig jars from Google maven. Why: sandbox has no Gradle/Android Studio and the nix android SDK fails to build. The app checks its key via `POST /api/v1/device/ping` and shows live status. Only the app signing keystore (not in repo) must stay the same for updates.
- Plugin compatibility: any POST to `/`, `/api/*` or `/api/public/v1/payments/*` goes to `handleAnyPost` (paths with "verify" verify, others create), bodies may be JSON or form with alias fields, and all payment responses carry CORS + `status: true/false`. Why: client panels append their own paths (e.g. `/api/checkout-v2`) to whatever base URL is entered.

## Owner administration
- Owner administration uses an isolated portal with no links in merchant/public navigation; every privileged read/write verifies an encrypted cookie, an unexpired revocable database session and the owner role. Why: merchant sessions must never grant platform access.
- Keep admin credentials in server-only secrets; create sessions only after a timing-safe password comparison and a durable rate-limit check. Why: client state and hidden URLs are not authorization.
- Admin changes use allowlisted, transactional SQL operations with audit logs; completed payments and ledger entries are not manually editable. Why: platform control must preserve financial history and matching integrity.
- Merchant and brand suspension controls are service-only and enforced at payment/authentication/ingestion entry points and database triggers. Why: merchants cannot bypass suspension by editing their own settings.

## Brand presentation
- Render the shared logo component with the generated transparent logo asset; derive the browser favicon from the same asset so navigation and browser identity stay consistent.
- Preserve existing service URLs and Android package/download paths during display-name rebranding so installed readers and client integrations keep working.

## Subscription billing
- Subscription wallets are separate from merchant payment ledgers; purchase, settlement, receipt replay protection and deposit credit run in transactional SQL functions so concurrent requests cannot duplicate money.
- Owner deposits use the service-only owner_gateway_config merchant, never a login-owned merchant pool or reader; wallet_deposits identifies the beneficiary. Why: platform deposits must be isolated even from the owner's merchant dashboard.
- Checkout stops its waiting animation after 15 seconds but keeps matching/polling until settlement or expiry. Why: delayed notifications are not proof of failed payment.
- Enforce subscription expiry and resource capacity in database triggers and gateway entry points; use -1 only for explicitly unlimited plan limits, and snapshot limits on purchase so editing a catalogue does not rewrite paid entitlements.
- Manual review uses authenticated merchant ownership or the isolated owner session, an audit reason and the shared settlement function; preserve settled history and trim only the activity feed to 500 events.
- Billing screens share query-backed view modules and protected server functions; keep owner billing controls isolated from merchant navigation.
