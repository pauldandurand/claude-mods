import { test, expect } from 'claude-code/testing'

test('the bar waits for the first reply, offers no action buttons yet, and can be closed', async $ => {
  const ui = await $.ui.mount({
    plugin: 'cache-keeper',
    surface: 'desktop',
    component: 'AbovePrompt',
    props: {
      hasSurvey: false,
      isWorking: false,
      maxRows: 3,
      bodyColumns: 80,
      scroll: { offset: 0, bodyRows: 3 },
      view: {},
    },
  })

  expect(await ui.find({ type: 'Text', text: /waiting for first reply/ })).toBeDefined()
  expect(await ui.find({ key: 'compact' })).toBeUndefined()
  expect(await ui.find({ key: 'handoff' })).toBeUndefined()
  expect(await ui.find({ key: 'close' })).toBeDefined()
  await ui.unmount()
})

const BAND = {
  plugin: 'cache-keeper',
  surface: 'desktop',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isWorking: false,
    maxRows: 3,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 3 },
    view: {},
  },
} as const

test('pressing X hides the bar, and it returns when the next question is asked', async ($, on) => {
  on('ui.render', { component: 'AbovePrompt' }, async ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine bar</Text>
  })
  on('prompt.submit', (_$, e) => ({ text: e.text }))
  const ui = await $.ui.mount(BAND)
  expect(await ui.find({ key: 'close' })).toBeDefined()

  await ui.press({ key: 'close' })
  expect(await ui.find({ key: 'close' })).toBeUndefined()

  await $.prompt.submit({ text: 'next question', wait: false, origin: { kind: 'composer' } })
  expect(await ui.find({ key: 'close' })).toBeDefined()
  await ui.unmount()
})

test('pressing X changes nothing that other sessions share', async ($, on) => {
  let sharedWrites = 0
  on('ui.render', { component: 'AbovePrompt' }, async ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine bar</Text>
  })
  on('store.set', () => {
    sharedWrites += 1

    return { value: undefined }
  })
  const ui = await $.ui.mount(BAND)

  await ui.press({ key: 'close' })

  expect(sharedWrites).toBe(0)
  await ui.unmount()
})
