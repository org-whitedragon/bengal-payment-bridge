import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), create: vi.fn(), url: vi.fn(), from: vi.fn(), eq: vi.fn(), single: vi.fn(), maybeSingle: vi.fn() }));
vi.mock("@/lib/gateway.server", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/gateway.server")>();
  return { ...original, authenticateApiKey: mocks.auth, createPayment: mocks.create, checkoutUrl: mocks.url };
});
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from } }));
import { handleCreatePayment, handleGetPayment } from "@/lib/payment-api.server";

const id = "b85a8e08-2b51-4d82-bfea-1ff5267b71c8";
beforeEach(() => {
  vi.resetAllMocks();
  const chain = { select: vi.fn().mockReturnThis(), eq: mocks.eq, single: mocks.single, maybeSingle: mocks.maybeSingle };
  mocks.eq.mockReturnValue(chain);
  mocks.from.mockReturnValue(chain);
  mocks.auth.mockResolvedValue({ merchantId: "merchant", mode: "live", brandId: "brand" });
  mocks.single.mockResolvedValue({ data: { active: true } });
  mocks.create.mockResolvedValue({ id, status: "pending", amount: 200, mode: "live", expires_at: "2026-12-01T00:00:00Z" });
  mocks.url.mockResolvedValue(`https://gateway.example/c/brand/${id}`);
});
const request = () => new Request("https://gateway.example/api/public/v1/payments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ amount: 200, invoice_id: "INV-1" }) });

describe("payment API", () => {
  it("returns identical checkout_url and payment_url and uses the authenticated brand", async () => {
    const response = await handleCreatePayment(request());
    const body = await response.json();
    expect(response.status).toBe(201);
    expect(body.checkout_url).toBe(`https://gateway.example/c/brand/${id}`);
    expect(body.payment_url).toBe(body.checkout_url);
    expect(mocks.create).toHaveBeenCalledWith("merchant", "live", { amount: 200, invoice_id: "INV-1", brand_id: "brand" });
    expect(body).not.toHaveProperty("merchant_id");
  });
  it("rejects revoked or invalid keys before creating a payment", async () => {
    mocks.auth.mockResolvedValue(null);
    expect((await handleCreatePayment(request())).status).toBe(401);
    expect(mocks.create).not.toHaveBeenCalled();
  });
  it("rejects an inactive brand", async () => {
    mocks.single.mockResolvedValue({ data: { active: false } });
    expect((await handleCreatePayment(request())).status).toBe(403);
    expect(mocks.create).not.toHaveBeenCalled();
  });
  it("scopes payment reads to the authenticated merchant, brand and mode", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: { id, amount: 200, status: "paid", merchant_id: "merchant", brand_id: "brand", customer_phone: "private", metadata: { private: true } } });
    const response = await handleGetPayment(new Request(`https://gateway.example/api/public/v1/payments/${id}`), id);
    expect(mocks.eq).toHaveBeenCalledWith("merchant_id", "merchant");
    expect(mocks.eq).toHaveBeenCalledWith("brand_id", "brand");
    expect(mocks.eq).toHaveBeenCalledWith("mode", "live");
    expect(await response.json()).toEqual({ id, amount: 200, status: "COMPLETED" });
  });
});
describe("plugin compatibility", () => {
  it("accepts string amounts and redirect_url/full_name aliases", async () => {
    const { normalizeCreateBody } = await import("@/lib/payment-api.server");
    expect(normalizeCreateBody({ amount: "500", redirect_url: "https://shop.bd/ok", full_name: "Rahim", order_id: 7 }))
      .toEqual({ amount: 500, success_url: "https://shop.bd/ok", customer_name: "Rahim", invoice_id: "7" });
  });
  it("creates from form-encoded bodies and returns status true", async () => {
    const req = new Request("https://gateway.example/api/checkout-v2", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "amount=300&invoice_id=INV-9" });
    const { handleAnyPost } = await import("@/lib/payment-api.server");
    const response = await handleAnyPost(req);
    const body = await response.json();
    expect(response.status).toBe(201);
    expect(body.status).toBe(true);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect(mocks.create).toHaveBeenCalledWith("merchant", "live", { amount: 300, invoice_id: "INV-9", brand_id: "brand" });
  });
  it("routes verify paths to a scoped payment read", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: { id, amount: 200, status: "paid", merchant_id: "merchant", brand_id: "brand" } });
    const req = new Request("https://gateway.example/api/verify-payment", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ payment_id: id }) });
    const { handleAnyPost } = await import("@/lib/payment-api.server");
    expect((await (await handleAnyPost(req)).json()).status).toBe("COMPLETED");
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
