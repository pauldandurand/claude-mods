declare module 'claude-code' {
  interface PluginState {
    'cache-keeper': {
      now: number
      cacheTouchedAt: number | null
      fiveHourPercent: number | null
      fiveHourResetsAt: string | null
      weekPercent: number | null
      weekResetsAt: string | null
      isHandingOff: boolean
      isOn: boolean
      isDismissed: boolean
    }
  }
}
