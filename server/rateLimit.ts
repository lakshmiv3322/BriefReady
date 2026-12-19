const requests = new Map<string, number[]>();
const MAX_KEYS = 500;

export function checkRateLimit(ip: string, now = Date.now(), limit = 20, windowMs = 10 * 60 * 1000): boolean {
  const cutoff = now - windowMs;
  for (const [key, timestamps] of requests) {
    if (timestamps.every((timestamp) => timestamp < cutoff)) requests.delete(key);
  }
  if (!requests.has(ip) && requests.size >= MAX_KEYS) {
    const oldest = requests.keys().next();
    if (!oldest.done) requests.delete(oldest.value);
  }
  const prior = (requests.get(ip) ?? []).filter((timestamp) => timestamp >= cutoff);
  if (prior.length >= limit) {
    requests.set(ip, prior);
    return false;
  }
  prior.push(now);
  requests.set(ip, prior);
  return true;
}
