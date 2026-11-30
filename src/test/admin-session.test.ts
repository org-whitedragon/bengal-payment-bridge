import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ cookie: vi.fn(), from: vi.fn(), maybeSingle: vi.fn() }));
vi.mock("@tanstack/react-start/server", () => ({
  useSession: mocks.cookie,
  setResponseHeader: vi.fn(),
}));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from } }));
import { requireAdmin, passwordMatches } from "@/lib/admin-session.server";
import { sha256Hex } from "@/lib/crypto";
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("ADMIN_SESSION_SECRET", "x".repeat(64));
  vi.stubEnv("ADMIN_PORTAL_PASSWORD", "test-owner-password-for-tests");
  const chain = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    gt: vi.fn().mockReturnThis(),
    maybeSingle: mocks.maybeSingle,
  };
  mocks.from.mockReturnValue(chain);
});
describe("Isolated admin authorization", () => {
  it("ordinary merchant browser sessions never grant admin access", async () => {
    mocks.cookie.mockResolvedValue({ data: {} });
    await expect(requireAdmin()).rejects.toThrow("অ্যাডমিন লগইন প্রয়োজন");
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it("expired or revoked admin sessions cannot access platform data", async () => {
    mocks.cookie.mockResolvedValue({
      data: {
        token: "test-token",
        passwordVersion: await sha256Hex("test-owner-password-for-tests"),
      },
    });
    mocks.maybeSingle.mockResolvedValue({ data: null });
    await expect(requireAdmin()).rejects.toThrow("অ্যাডমিন সেশন শেষ হয়েছে");
  });
  it("requires an owner role even with a valid admin cookie", async () => {
    mocks.cookie.mockResolvedValue({
      data: {
        token: "test-token",
        passwordVersion: await sha256Hex("test-owner-password-for-tests"),
      },
    });
    mocks.maybeSingle
      .mockResolvedValueOnce({ data: { id: "session", user_id: "user" } })
      .mockResolvedValueOnce({ data: null });
    await expect(requireAdmin()).rejects.toThrow("অনুমতি নেই");
  });
  it("password changes invalidate old admin cookies", async () => {
    mocks.cookie.mockResolvedValue({
      data: { token: "test-token", passwordVersion: "old-version" },
    });
    await expect(requireAdmin()).rejects.toThrow("অ্যাডমিন লগইন প্রয়োজন");
  });
  it("only a matching special password passes comparison", () => {
    expect(passwordMatches("correct-password", "correct-password")).toBe(true);
    expect(passwordMatches("wrong", "correct-password")).toBe(false);
  });
});
