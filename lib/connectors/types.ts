export type ConnectorId = 'weather' | 'google' | 'garmin' | 'cairn' | 'meals' | 'mood' | 'habits' | 'cash' | 'bingo'

export type ConnectorResult<T> = {
  data: T
  syncedAt: Date | null
  error?: string
}

export type Connector<T> = {
  id: ConnectorId
  read(userId: string): Promise<ConnectorResult<T>>
}
