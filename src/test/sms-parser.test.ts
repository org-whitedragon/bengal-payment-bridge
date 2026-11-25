import { describe, expect, it } from "vitest";
import { parseMfsSms, sampleSms } from "@/lib/sms-parser";

describe("MFS SMS parser", () => {
  it("parses a bKash incoming payment", () => {
    const r = parseMfsSms(sampleSms("bkash", 1250, "BK7Q2M9XA1", "01712345678"));
    expect(r).toMatchObject({ ok: true, data: { provider: "bkash", amount: 1250, trx_id: "BK7Q2M9XA1", sender: "01712345678" } });
  });
  it("parses Nagad and Rocket", () => {
    expect(parseMfsSms(sampleSms("nagad", 500, "7XK9P2QA", "01811111111"))).toMatchObject({ ok: true, data: { provider: "nagad", amount: 500, trx_id: "7XK9P2QA" } });
    expect(parseMfsSms(sampleSms("rocket", 2000.5, "1234567890", "01911111111"))).toMatchObject({ ok: true, data: { provider: "rocket", amount: 2000.5 } });
  });
  it("rejects OTP messages even from bKash", () => {
    expect(parseMfsSms({ sender: "bKash", body: "Your bKash verification code is 482913. Never share this OTP." })).toEqual({ ok: false, reason: "sensitive_content" });
  });
  it("rejects personal SMS from unknown senders", () => {
    expect(parseMfsSms({ sender: "+8801819000000", body: "received Tk 500 TrxID ABCDEFGH12" })).toEqual({ ok: false, reason: "sender_not_allowed" });
  });
  it("rejects outgoing transfers", () => {
    expect(parseMfsSms({ sender: "bKash", body: "Send Money Tk 500.00 to 01712345678 successful. TrxID BK7Q2M9XA1" })).toEqual({ ok: false, reason: "not_incoming_payment" });
  });
});
