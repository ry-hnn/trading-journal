import type { Trade } from '../types'

// "Swing, earnings " -> ['swing', 'earnings']
export const tagList = (t: Trade) =>
  (t.tags ?? '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean)

// Local YYYY-MM-DD, so it compares directly with <input type="date"> values
export const localDay = (iso: string) => new Date(iso).toLocaleDateString('en-CA')
