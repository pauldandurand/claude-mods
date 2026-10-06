export type Limit = { kind: string; percentUsed: number }

export function secondsLeft(
  lastRequestAt: number | null,
  ttlSeconds: number,
  now: number,
): number | null {
  if (lastRequestAt === null) return null
  const elapsed = Math.floor((now - lastRequestAt) / 1000)

  return Math.max(0, ttlSeconds - elapsed)
}

export function fiveHourPercent(limits: Limit[]): number | null {
  const fiveHour = limits.find(limit => limit.kind === 'five_hour')

  return fiveHour === undefined ? null : Math.round(fiveHour.percentUsed)
}

export type BandStage = 'waiting' | 'warm' | 'cold' | 'expired'

export function bandStage(left: number | null, warnSeconds: number): BandStage {
  if (left === null) return 'waiting'
  if (left === 0) return 'expired'

  return left <= warnSeconds ? 'cold' : 'warm'
}

export function bandText(left: number | null, fiveHour: number | null): string {
  const cache =
    left === null
      ? 'Cache: waiting for first reply'
      : left === 0
        ? 'Cache expired'
        : left < 60
          ? 'Cache <1 min'
          : `Cache ${Math.floor(left / 60)} min`

  return fiveHour === null ? cache : `${cache} · 5h ${fiveHour}%`
}

const CACHE_TTL_SECONDS: Record<string, number> = { '5m': 300, '1h': 3600 }

export function effectiveTtlSeconds(configured: number, claudeCodeTtl: string | undefined): number {
  return (claudeCodeTtl === undefined ? undefined : CACHE_TTL_SECONDS[claudeCodeTtl]) ?? configured
}

export function parseSubcommand(args: string): 'on' | 'off' | 'status' | 'invalid' {
  const word = args.trim().toLowerCase()
  if (word === '') return 'status'

  return word === 'on' || word === 'off' || word === 'status' ? word : 'invalid'
}

export function isHandoff(reply: string): boolean {
  return reply.trimStart().startsWith('## Handoff')
}
