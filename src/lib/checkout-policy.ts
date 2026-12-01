export const VERIFICATION_WAIT_MS = 15000;

export function verificationWaitRemaining(startedAt: string | null, now = Date.now()) {
  const started = startedAt ? Date.parse(startedAt) : now;
  return Math.max(0, VERIFICATION_WAIT_MS - Math.max(0, now - (Number.isFinite(started) ? started : now)));
}