/**
 * Sliding-window limiter held in memory. Each serverless instance counts on its own,
 * so this slows abuse but is not a hard cap. Set a spend limit with the provider too.
 */
export function createRateLimiter(rules: { limit: number; windowMs: number }[]) {
  const hits = new Map<string, number[]>()
  const longest = Math.max(...rules.map((r) => r.windowMs))

  return (key: string, now = Date.now()): boolean => {
    if (hits.size > 5000) {
      for (const [k, times] of hits) if (now - times[times.length - 1] > longest) hits.delete(k)
    }
    const times = (hits.get(key) ?? []).filter((t) => now - t < longest)
    const allowed = rules.every(
      (r) => times.filter((t) => now - t < r.windowMs).length < r.limit,
    )
    if (allowed) times.push(now)
    if (times.length) hits.set(key, times)
    return allowed
  }
}
