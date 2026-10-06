import { test, expect } from 'claude-code/testing'

test('the bar waits for the first reply and offers no buttons yet', async $ => {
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
  await ui.unmount()
})
