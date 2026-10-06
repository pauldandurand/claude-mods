import { test, expect } from 'claude-code/testing'

import {
  bandStage,
  bandText,
  effectiveTtlSeconds,
  fiveHourUsage,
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

test('the bar shows whole minutes remaining, without seconds', () => {
  expect(bandText(163, null)).toBe('Cache 2 min remaining')
  expect(bandText(232, null)).toBe('Cache 3 min remaining')
})

test('the bar says under one minute when less than a minute is left', () => {
  expect(bandText(59, null)).toBe('Cache <1 min remaining')
})

test('the bar says expired at zero', () => {
  expect(bandText(0, null)).toBe('Cache expired')
})

test('the bar waits for the first reply when there is no countdown yet', () => {
  expect(bandText(null, null)).toBe('Cache: waiting for first reply')
})

test('the bar adds when usage resets and how much is used', () => {
  expect(bandText(51 * 60, { percent: 12, resetsAt })).toBe(
    'Cache 51 min remaining. Usage resets at 5:20 pm, 12% used',
  )
})

test('the bar shows only the percent used when the reset time is unknown', () => {
  expect(bandText(232, { percent: 12, resetsAt: null })).toBe(
    'Cache 3 min remaining. Usage 12% used',
  )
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
  expect(bandText(3600, null)).toBe('Cache 60 min remaining')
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
