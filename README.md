# Bengal Payment Bridge

Build a complete white-label MFS automated payment gateway platform (similar to Sohoj Pay / Rupantor Pay) for Bangladeshi mobile financial services (bKash, Nagad, Rocket, Upay).

Key features:
1. Multi-tenant Merchant Dashboard: Merchant authentication, API key management (Live & Test keys), Webhook / IPN URL configuration with HMAC secret, transaction logs & analytics, balance ledger, payment link generator, and interactive Developer API docs with cURL / PHP / Node.js code snippets.
2. Dynamic White-Label Checkout Page: Checkout UI that automatically syncs and adapts branding (merchant logo, business name, primary and accent theme colors, and custom domain mapping). Customers can select bKash, Nagad, or Rocket, see designated payment number (Send Money / Cash Out) from the active number pool with copy buttons and step-by-step instructions, enter TrxID, and get live status updates with automatic redirect on confirmation.
3. Mobile Device Notification Ingestion Engine: A secure ingestion endpoint (POST /api/v1/device/sync-sms with bearer token / device secret authentication) to receive incoming MFS payment SMS/notification events. Designed with zero-trust privacy controls: strictly accepts only bKash, Nagad, and Rocket payment notifications (extracting provider, amount, trx_id, sender, timestamp) and rejects any unrelated personal SMS or sensitive OTPs.
4. Real-time Transaction Auto-Matching: Automated engine that validates submitted TrxID and amount against ingested device transactions within a configured time window, prevents replay/duplicate attacks, marks status as PAID / COMPLETED, and instantly triggers an HMAC-SHA256 signed webhook to the merchant callback URL.
5. Number Pool & SIM Switcher: Management of bKash, Nagad, and Rocket numbers with daily volume/limit tracking (e.g. 25,000 BDT/day), automatically rotating numbers when limits are reached.
6. Test Simulator & Sandbox: An in-app simulator to test the end-to-end flow by simulating incoming bKash/Nagad SMS notifications and verifying instant matching, webhook delivery, and merchant checkout.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://bengal-payment-bridge.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/de465c6e-3886-4194-8ada-a2ce8f2213a5).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
