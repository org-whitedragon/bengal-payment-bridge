// Zero-trust MFS notification parser. Only incoming bKash / Nagad / Rocket payment
// notifications are accepted; everything else (personal SMS, OTPs, outgoing transfers)
// is rejected and its body is never stored.
export type Provider = "bkash" | "nagad" | "rocket";
export const PROVIDERS: Provider[] = ["bkash", "nagad", "rocket"];

const SENDER_ALLOWLIST: Record<Provider, string[]> = {
  bkash: ["bkash", "16247"],
  nagad: ["nagad", "16167"],
  rocket: ["16216", "rocket", "dbbl"],
};

const SENSITIVE =
  /\b(otp|one[\s-]?time|verification|verify|pin|password|passcode|security code|do not share|don't share|never share)\b/i;

export type ParsedTransaction = {
  provider: Provider;
  amount: number;
  trx_id: string;
  sender: string | null;
  timestamp: string;
};

export type ParseResult =
  | { ok: true; data: ParsedTransaction }
  | { ok: false; reason: "sender_not_allowed" | "sensitive_content" | "not_incoming_payment" | "unparseable" };

export function detectProvider(sender: string): Provider | null {
  const s = sender.toLowerCase().replace(/[^a-z0-9]/g, "");
  for (const p of PROVIDERS) {
    if (SENDER_ALLOWLIST[p].some((a) => s === a || s.includes(a))) return p;
  }
  return null;
}

function toAmount(raw: string | undefined): number | null {
  if (!raw) return null;
  const n = Number.parseFloat(raw.replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 && n < 10_000_000 ? Math.round(n * 100) / 100 : null;
}

export function parseMfsSms(input: { sender: string; body: string; timestamp?: string | number | null }): ParseResult {
  const provider = detectProvider(input.sender ?? "");
  if (!provider) return { ok: false, reason: "sender_not_allowed" };
  const body = (input.body ?? "").slice(0, 1000);
  if (SENSITIVE.test(body)) return { ok: false, reason: "sensitive_content" };
  if (!/received/i.test(body)) return { ok: false, reason: "not_incoming_payment" };

  let amount: number | null = null;
  let trx: string | undefined;
  let sender: string | undefined;

  if (provider === "bkash") {
    amount = toAmount(body.match(/received\s+Tk\.?\s*([\d,]+(?:\.\d+)?)/i)?.[1]);
    sender = body.match(/from\s+(01\d{9})/i)?.[1];
    trx = body.match(/TrxID\s*:?\s*([A-Z0-9]{8,12})/i)?.[1];
  } else if (provider === "nagad") {
    amount = toAmount(body.match(/Amount\s*:?\s*Tk\.?\s*([\d,]+(?:\.\d+)?)/i)?.[1]);
    sender = body.match(/Sender\s*:?\s*(01\d{9})/i)?.[1];
    trx = body.match(/Tx[n]?ID\s*:?\s*([A-Z0-9]{6,12})/i)?.[1];
  } else {
    amount = toAmount(body.match(/Tk\.?\s*([\d,]+(?:\.\d+)?)\s*received/i)?.[1]);
    sender = body.match(/A\/C\s*:?\s*([\d*]{4,14})/i)?.[1];
    trx = body.match(/Txn?Id\s*:?\s*([A-Z0-9]{6,14})/i)?.[1];
  }
  if (!amount || !trx) return { ok: false, reason: "unparseable" };

  let ts = new Date();
  if (input.timestamp != null && input.timestamp !== "") {
    const d = new Date(typeof input.timestamp === "number" ? input.timestamp : String(input.timestamp));
    if (!Number.isNaN(d.getTime())) ts = d;
  }
  return {
    ok: true,
    data: { provider, amount, trx_id: trx.toUpperCase(), sender: sender ?? null, timestamp: ts.toISOString() },
  };
}

export function sampleSms(provider: Provider, amount: number, trxId: string, from: string) {
  const a = amount.toFixed(2);
  const when = new Date().toLocaleString("en-GB");
  if (provider === "bkash")
    return { sender: "bKash", body: `You have received Tk ${a} from ${from}. Ref . Fee Tk 0.00. Balance Tk 12,540.00. TrxID ${trxId} at ${when}` };
  if (provider === "nagad")
    return { sender: "NAGAD", body: `Money Received.\nAmount: Tk ${a}\nSender: ${from}\nRef: N/A\nTxnID: ${trxId}\nBalance: Tk 8,210.00\n${when}` };
  return { sender: "16216", body: `Tk${a} received from A/C:***${from.slice(-3)} Fee:Tk0, Your A/C Balance: Tk5,300.00 TxnId:${trxId} Date:${when}` };
}
