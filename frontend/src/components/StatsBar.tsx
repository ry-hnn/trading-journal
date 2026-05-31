import type { Trade } from '../types'

interface Props {
  trades: Trade[]
}

function fmt(n: number) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export default function StatsBar({ trades }: Props) {
  const closed = trades.filter(t => t.pnl !== null)
  const open = trades.filter(t => t.pnl === null)

  const totalPnl = closed.reduce((sum, t) => sum + (t.pnl ?? 0), 0)
  const wins = closed.filter(t => (t.pnl ?? 0) > 0)
  const winRate = closed.length > 0 ? (wins.length / closed.length) * 100 : null
  const avgSize =
    trades.length > 0
      ? trades.reduce((sum, t) => sum + t.quantity * t.entry_price, 0) / trades.length
      : null

  const pnlColor = totalPnl > 0 ? 'positive' : totalPnl < 0 ? 'negative' : ''

  return (
    <div className="stats-bar">
      <div className="stat-card">
        <span className="stat-label">Total P&amp;L</span>
        <span className={`stat-value td-pnl ${closed.length === 0 ? '' : pnlColor}`}>
          {closed.length === 0
            ? '—'
            : `${totalPnl >= 0 ? '+' : '-'}$${fmt(Math.abs(totalPnl))}`}
        </span>
        <span className="stat-sub">{closed.length} closed trade{closed.length !== 1 ? 's' : ''}</span>
      </div>

      <div className="stat-card">
        <span className="stat-label">Win Rate</span>
        <span className="stat-value">
          {winRate === null ? '—' : `${winRate.toFixed(0)}%`}
        </span>
        <span className="stat-sub">
          {closed.length === 0 ? 'No closed trades' : `${wins.length}W · ${closed.length - wins.length}L`}
        </span>
      </div>

      <div className="stat-card">
        <span className="stat-label">Avg Position</span>
        <span className="stat-value">
          {avgSize === null ? '—' : `$${fmt(avgSize)}`}
        </span>
        <span className="stat-sub">qty × entry price</span>
      </div>

      <div className="stat-card">
        <span className="stat-label">Trades</span>
        <span className="stat-value">{trades.length}</span>
        <span className="stat-sub">{open.length} open · {closed.length} closed</span>
      </div>
    </div>
  )
}
