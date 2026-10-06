import { test, expect } from 'claude-code/testing'

import {
  bandStage,
  bandText,
  effectiveTtlSeconds,
  fiveHourPercent,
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

test('the bar shows whole minutes left, without seconds', () => {
  expect(bandText(163, null)).toBe('Cache 2 min')
  expect(bandText(232, null)).toBe('Cache 3 min')
})

test('the bar says under one minute when less than a minute is left', () => {
  expect(bandText(59, null)).toBe('Cache <1 min')
  expect(bandText(1, null)).toBe('Cache <1 min')
})

test('the bar says expired at zero', () => {
  expect(bandText(0, null)).toBe('Cache expired')
})

test('the bar waits for the first reply when there is no countdown yet', () => {
  expect(bandText(null, null)).toBe('Cache: waiting for first reply')
})

test('the bar adds the 5-hour limit once a reading exists', () => {
  expect(bandText(232, 23)).toBe('Cache 3 min · 5h 23%')
})

test('the 5-hour limit is rounded to a whole percent', () => {
  expect(fiveHourPercent([{ kind: 'five_hour', percentUsed: 23.5 }])).toBe(24)
})

test('the 5-hour limit ignores the weekly limit', () => {
  expect(fiveHourPercent([{ kind: 'seven_day', percentUsed: 41 }])).toBe(null)
  expect(fiveHourPercent([])).toBe(null)
})

test('a full hour reads as 60 minutes', () => {
  expect(bandText(3600, null)).toBe('Cache 60 min')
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
