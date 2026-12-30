import { test, expect } from 'claude-code/testing'

import {
  bandStage,
  bandText,
  effectiveTtlSeconds,
  fiveHourUsage,
  weekUsage,
  formatResetTime,
  isHandoff,
  parseSubcommand,
  secondsLeft,
} from './model'

test('no countdown before the first response', () => {
  expect(secondsLeft(null, 300, 1_000_000)).toBe(null)
})

test('the countdown starts at the full lifetime when a request starts', () => {
  expect(secondsLeft(1_000_000, 300, 1_000_000)).toBe(300)
})

test('the countdown shrinks by the seconds since the last request', () => {
  expect(secondsLeft(1_000_000, 300, 1_000_000 + 68_000)).toBe(232)
})

test('the countdown stops at zero once the cache has expired', () => {
  expect(secondsLeft(1_000_000, 300, 1_000_000 + 400_000)).toBe(0)
})

const resetsAt = new Date(2026, 9, 6, 17, 20).toISOString()
const weekResetsAt = new Date(2026, 9, 11, 9, 0).toISOString()

test('the bar shows whole minutes, without seconds', () => {
  expect(bandText(163, null, null)).toBe('Cache 2 min.')
  expect(bandText(232, null, null)).toBe('Cache 3 min.')
})

test('the bar says under one minute when less than a minute is left', () => {
  expect(bandText(59, null, null)).toBe('Cache <1 min.')
})

test('the bar says expired at zero', () => {
  expect(bandText(0, null, null)).toBe('Cache expired.')
})

test('the bar waits for the first reply when there is no countdown yet', () => {
  expect(bandText(null, null, null)).toBe('Cache: waiting for first reply.')
})

test('the bar adds the 5-hour usage with its reset time, then the week with its reset day', () => {
  expect(bandText(58 * 60, { percent: 73, resetsAt }, { percent: 19, resetsAt: weekResetsAt })).toBe(
    'Cache 58 min. Usage 73% used, resets 5:20 pm. Week 19% used, resets Sunday.',
  )
})

test('the bar shows only the percent when the reset time is unknown', () => {
  expect(bandText(232, { percent: 12, resetsAt: null }, null)).toBe('Cache 3 min. Usage 12% used.')
})

test('the bar shows the week alone when the 5-hour usage is unknown', () => {
  expect(bandText(232, null, { percent: 19, resetsAt: null })).toBe('Cache 3 min. Week 19% used.')
})

test('the weekly usage is rounded to a whole percent and carries its reset time', () => {
  expect(weekUsage([{ kind: 'seven_day', percentUsed: 19.4, resetsAt: weekResetsAt }])).toEqual({
    percent: 19,
    resetsAt: weekResetsAt,
  })
})

test('the weekly usage ignores the 5-hour limit, and is absent without a reading', () => {
  expect(weekUsage([{ kind: 'five_hour', percentUsed: 73 }])).toBe(null)
  expect(weekUsage([])).toBe(null)
})

test('the reset time reads in 12-hour form with am or pm', () => {
  expect(formatResetTime(new Date(2026, 9, 6, 17, 20))).toBe('5:20 pm')
  expect(formatResetTime(new Date(2026, 9, 6, 9, 5))).toBe('9:05 am')
  expect(formatResetTime(new Date(2026, 9, 6, 0, 30))).toBe('12:30 am')
  expect(formatResetTime(new Date(2026, 9, 6, 12, 0))).toBe('12:00 pm')
})

test('the 5-hour usage is rounded to a whole percent and carries its reset time', () => {
  expect(fiveHourUsage([{ kind: 'five_hour', percentUsed: 23.5, resetsAt }])).toEqual({
    percent: 24,
    resetsAt,
  })
})

test('the 5-hour usage has no reset time when none was reported', () => {
  expect(fiveHourUsage([{ kind: 'five_hour', percentUsed: 12 }])).toEqual({
    percent: 12,
    resetsAt: null,
  })
})

test('the 5-hour usage ignores the weekly limit', () => {
  expect(fiveHourUsage([{ kind: 'seven_day', percentUsed: 41 }])).toBe(null)
  expect(fiveHourUsage([])).toBe(null)
})

test('a full hour reads as 60 minutes', () => {
  expect(bandText(3600, null, null)).toBe('Cache 60 min.')
})

test('Claude Code\'s own 1-hour cache setting wins over the configured lifetime', () => {
  expect(effectiveTtlSeconds(300, '1h')).toBe(3600)
})

test('Claude Code\'s own 5-minute cache setting wins over the configured lifetime', () => {
  expect(effectiveTtlSeconds(3600, '5m')).toBe(300)
})

test('the configured lifetime applies when Claude Code has no cache setting', () => {
  expect(effectiveTtlSeconds(3600, undefined)).toBe(3600)
  expect(effectiveTtlSeconds(3600, 'forever')).toBe(3600)
})

test('the command accepts on, off and status, ignoring case and spaces', () => {
  expect(parseSubcommand(' ON ')).toBe('on')
  expect(parseSubcommand('off')).toBe('off')
  expect(parseSubcommand('')).toBe('status')
  expect(parseSubcommand('status')).toBe('status')
})

test('the command rejects anything else', () => {
  expect(parseSubcommand('restart')).toBe('invalid')
})

test('a reply that starts with the handoff heading is a handoff', () => {
  expect(isHandoff('## Handoff\n**Current goal:** x')).toBe(true)
})

test('any other reply is not a handoff, so the session is not cleared', () => {
  expect(isHandoff('Sorry, I cannot do that.')).toBe(false)
  expect(isHandoff('')).toBe(false)
})

test('the bar is waiting until a first request has started', () => {
  expect(bandStage(null, 60)).toBe('waiting')
})

test('the bar is warm while more than the warn threshold remains', () => {
  expect(bandStage(61, 60)).toBe('warm')
})

test('the bar is cold, offering buttons, at the warn threshold', () => {
  expect(bandStage(60, 60)).toBe('cold')
  expect(bandStage(1, 60)).toBe('cold')
})

test('the bar is expired at zero', () => {
  expect(bandStage(0, 60)).toBe('expired')
})
