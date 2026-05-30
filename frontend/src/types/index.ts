export interface User {
  id: number
  email: string
  is_active: boolean
  created_at: string
}

export interface Trade {
  id: number
  user_id: number
  symbol: string
  side: 'long' | 'short'
  quantity: number
  entry_price: number
  exit_price: number | null
  entry_date: string
  exit_date: string | null
  notes: string | null
  tags: string | null
  pnl: number | null
  created_at: string
  updated_at: string
}
