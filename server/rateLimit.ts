const requests = new Map<string, number[]>();

export function checkRateLimit(ip: string, now = Date.now(), limit = 20, windowMs = 10 * 60 * 1000): boolean {
  const cutoff = now - windowMs;
  const prior = (requests.get(ip) ?? []).filter((timestamp) => timestamp >= cutoff);
  if (prior.length >= limit) {
    requests.set(ip, prior);
    return false;
  }
  prior.push(now);
  requests.set(ip, prior);
  return true;
}
