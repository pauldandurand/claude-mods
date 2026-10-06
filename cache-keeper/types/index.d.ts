declare module 'claude-code' {
  interface PluginState {
    'cache-keeper': {
      now: number
      cacheTouchedAt: number | null
      fiveHourPercent: number | null
      fiveHourResetsAt: string | null
      isHandingOff: boolean
      isOn: boolean
    }
  }
}
