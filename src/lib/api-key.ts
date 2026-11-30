import { randomToken } from "./crypto";

export function generateApiKey() {
  return randomToken(32);
}

export function readApiKey(headers: Headers): string | null {
  const authorization = headers.get("authorization");
  const bearer = authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];
  const tokens = [bearer, headers.get("x-api-key"), headers.get("rt-api-key")]
    .filter((value): value is string => Boolean(value?.trim()))
    .map((value) => value.trim());
  if (!tokens.length || new Set(tokens).size !== 1) return null;
  const token = tokens[0];
  if (!token || !/^(?:[A-Za-z0-9]{32}|sk_(?:live|test)_[A-Za-z0-9]{32})$/.test(token)) return null;
  return token;
}