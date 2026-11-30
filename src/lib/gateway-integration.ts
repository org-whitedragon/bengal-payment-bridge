export const GATEWAY_NAME = "White Dragon Pay";
export const GATEWAY_ORIGIN = "https://bengal-payment-bridge.lovable.app";
export const PAYMENT_ENDPOINT = `${GATEWAY_ORIGIN}/api/public/v1/payments`;

export function lovableIntegrationPrompt(brandName?: string) {
  return `আমার সাইটে ${GATEWAY_NAME} পেমেন্ট গেটওয়ে যুক্ত করো${brandName ? `; ব্র্যান্ড: ${brandName}` : ""}।
API payment-create URL: ${PAYMENT_ENDPOINT}
Payment verify: GET ${PAYMENT_ENDPOINT}/{payment_id}
Authentication: Authorization: Bearer <brand API key> (X-API-KEY বা RT-API-KEY-ও গ্রহণ করে)।
প্রথমে secure Secrets form দিয়ে WHITE_DRAGON_API_KEY চাও। আসল key চ্যাটে, frontend, localStorage, VITE_* বা repository-তে রেখো না।
Admin panel-এ gateway enabled/disabled, display name, HTTPS API endpoint, success/cancel URL বদলানো ও নিরাপদে key replace করার ব্যবস্থা করো। শুধু অনুমোদিত admin এগুলো বদলাবে। Key masked থাকবে; server-side encrypted storage বা managed Secrets ব্যবহার করো। Admin-এর দেওয়া endpoint-এ key পাঠানোর আগে HTTPS এবং অনুমোদিত gateway host যাচাই করো; private-network URL নিষিদ্ধ রাখো।
অর্ডার তৈরি করে তার ID ও সঠিক amount নিজের server/database থেকে নাও; customer-এর amount বিশ্বাস করো না। TanStack Start হলে authenticated createServerFn ব্যবহার করো; অন্য framework হলে তার server-side equivalent। Gateway-তে POST JSON: amount, invoice_id, success_url, cancel_url। Non-2xx response সামলাও। Payment ID নিজের order-এর সাথে save করো, তারপর checkout_url (payment_url alias)-এ redirect করো।
ফিরে আসলেই Paid দেখাবে না: server থেকে GET verify করে status COMPLETED, amount, invoice_id, live mode এবং order-এর saved payment_id মিললে শুধু একবার Paid/fulfil করো। Actual statuses: pending, verifying, paid (GET-এ COMPLETED), expired।
Webhook চাইলে নিজের authenticated-signature handler /api/public/payment/ipn বানাও; gateway-এর API & webhooks পেজে URL ও signing secret সেট করতে বলো। HMAC-SHA256(timestamp + '.' + raw body), x-signature, x-timestamp যাচাই করো; ৫ মিনিটের বেশি পুরোনো timestamp ও duplicate event reject করো। যাচাই ছাড়া Paid করো না।
Brand-এর নাম, নম্বর ও checkout branding gateway থেকেই আসবে। অন্য provider-এর plugin-এর সাথে স্বয়ংক্রিয় compatibility ধরে নিও না।`;
}