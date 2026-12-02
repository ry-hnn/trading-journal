import { useState, useEffect, lazy, Suspense } from 'react'
import { useAuth } from '../context/AuthContext'
import { api } from '../api/client'
import TradeModal from '../components/TradeModal'
import StatsBar from '../components/StatsBar'
import { tagList, localDay } from '../utils/trades'
import type { Trade } from '../types'

// Loaded on demand so the landing and login pages don't download the chart library
const Charts = lazy(() => import('../components/Charts'))

const EMPTY_FORM = {
  symbol: '',
  side: 'long' as 'long' | 'short',
  quantity: '',
  entry_price: '',
  entry_date: new Date().toISOString().slice(0, 16),
  exit_price: '',
  notes: '',
  tags: '',
}

// Win/loss match StatsBar: a win is a closed trade with P&L > 0, any other closed trade is a loss
const STATUS_FILTERS = {
  all: () => true,
  open: (t: Trade) => t.exit_price === null,
  closed: (t: Trade) => t.exit_price !== null,
  win: (t: Trade) => t.pnl !== null && t.pnl > 0,
  loss: (t: Trade) => t.pnl !== null && t.pnl <= 0,
}
type StatusFilter = keyof typeof STATUS_FILTERS

const EMPTY_FILTERS = { search: '', tag: '', status: 'all' as StatusFilter, from: '', to: '' }

function formatPrice(n: number | null) {
  if (n === null) return '—'
  return `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function formatPnl(n: number | null) {
  if (n === null) return '—'
  const abs = `$${Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  return n >= 0 ? `+${abs}` : `-${abs}`
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
  })
}

export default function TradesPage() {
  const { user, logout } = useAuth()
  const [trades, setTrades] = useState<Trade[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null)
  const [filters, setFilters] = useState(EMPTY_FILTERS)

  const allTags = [...new Set(trades.flatMap(tagList))].sort()
  const query = filters.search.trim().toLowerCase()
  const visibleTrades = trades.filter(t =>
    (!query || `${t.symbol} ${t.notes ?? ''}`.toLowerCase().includes(query)) &&
    (!filters.tag || tagList(t).includes(filters.tag)) &&
    STATUS_FILTERS[filters.status](t) &&
    (!filters.from || localDay(t.entry_date) >= filters.from) &&
    (!filters.to || localDay(t.entry_date) <= filters.to)
  )
  const hasFilters = JSON.stringify(filters) !== JSON.stringify(EMPTY_FILTERS)

  function setFilter<K extends keyof typeof EMPTY_FILTERS>(key: K, value: (typeof EMPTY_FILTERS)[K]) {
    setFilters(f => ({ ...f, [key]: value }))
  }

  useEffect(() => {
    api.get<Trade[]>('/trades/')
      .then(setTrades)
      .finally(() => setIsLoading(false))
  }, [])

  function setField<K extends keyof typeof EMPTY_FORM>(key: K, value: (typeof EMPTY_FORM)[K]) {
    setForm(f => ({ ...f, [key]: value }))
  }

  async function handleCreate(e: { preventDefault(): void }) {
    e.preventDefault()
    setFormError('')
    setIsSubmitting(true)
    try {
      const payload: Record<string, unknown> = {
        symbol: form.symbol,
        side: form.side,
        quantity: Number(form.quantity),
        entry_price: Number(form.entry_price),
        entry_date: new Date(form.entry_date).toISOString(),
      }
      if (form.exit_price) payload.exit_price = Number(form.exit_price)
      if (form.notes) payload.notes = form.notes
      if (form.tags) payload.tags = form.tags

      const created = await api.post<Trade>('/trades/', payload)
      setTrades(prev => [created, ...prev])
      setForm(EMPTY_FORM)
      setShowForm(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create trade')
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleUpdate(updated: Trade) {
    setTrades(prev => prev.map(t => t.id === updated.id ? updated : t))
  }

  function handleDelete(id: number) {
    setTrades(prev => prev.filter(t => t.id !== id))
  }

  return (
    <div className="page">
      {selectedTrade && (
        <TradeModal
          trade={selectedTrade}
          onClose={() => setSelectedTrade(null)}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
        />
      )}
      <header className="page-header">
        <span className="page-logo">Trade Clarity</span>
        <div className="header-right">
          <span className="user-email">{user?.email}</span>
          <button className="btn-ghost" onClick={logout}>Sign out</button>
        </div>
      </header>

      <main className="page-main">
        <div className="section-header">
          <h2>My Trades</h2>
          <button
            className={showForm ? 'btn-ghost' : 'btn-primary'}
            onClick={() => { setShowForm(v => !v); setFormError('') }}
          >
            {showForm ? 'Cancel' : '+ New Trade'}
          </button>
        </div>

        {showForm && (
          <form className="trade-form" onSubmit={handleCreate}>
            <div className="form-grid">
              <div className="field">
                <label>Symbol</label>
                <input
                  value={form.symbol}
                  onChange={e => setField('symbol', e.target.value)}
                  placeholder="AAPL"
                  required
                />
              </div>
              <div className="field">
                <label>Side</label>
                <select
                  value={form.side}
                  onChange={e => setField('side', e.target.value as 'long' | 'short')}
                >
                  <option value="long">Long</option>
                  <option value="short">Short</option>
                </select>
              </div>
              <div className="field">
                <label>Quantity</label>
                <input
                  type="number" min="0" step="any"
                  value={form.quantity}
                  onChange={e => setField('quantity', e.target.value)}
                  placeholder="10"
                  required
                />
              </div>
              <div className="field">
                <label>Entry Price</label>
                <input
                  type="number" min="0" step="any"
                  value={form.entry_price}
                  onChange={e => setField('entry_price', e.target.value)}
                  placeholder="150.00"
                  required
                />
              </div>
              <div className="field">
                <label>Entry Date</label>
                <input
                  type="datetime-local"
                  value={form.entry_date}
                  onChange={e => setField('entry_date', e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Exit Price <span className="optional">optional</span></label>
                <input
                  type="number" min="0" step="any"
                  value={form.exit_price}
                  onChange={e => setField('exit_price', e.target.value)}
                  placeholder="160.00"
                />
              </div>
              <div className="field">
                <label>Notes <span className="optional">optional</span></label>
                <input
                  value={form.notes}
                  onChange={e => setField('notes', e.target.value)}
                  placeholder="Add a note…"
                />
              </div>
              <div className="field">
                <label>Tags <span className="optional">optional</span></label>
                <input
                  value={form.tags}
                  onChange={e => setField('tags', e.target.value)}
                  placeholder="swing, earnings"
                />
              </div>
            </div>
            {formError && <p className="error-msg">{formError}</p>}
            <button type="submit" className="btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : 'Log Trade'}
            </button>
          </form>
        )}

        {isLoading ? (
          <p className="empty-state">Loading trades…</p>
        ) : trades.length === 0 ? (
          <p className="empty-state">No trades yet. Log your first trade above.</p>
        ) : (
          <>
            <div className="filter-bar">
              <div className="form-grid">
                <div className="field">
                  <label>Search</label>
                  <input
                    value={filters.search}
                    onChange={e => setFilter('search', e.target.value)}
                    placeholder="Symbol or notes"
                  />
                </div>
                <div className="field">
                  <label>Tag</label>
                  <select value={filters.tag} onChange={e => setFilter('tag', e.target.value)}>
                    <option value="">All tags</option>
                    {allTags.map(tag => <option key={tag} value={tag}>{tag}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Status</label>
                  <select
                    value={filters.status}
                    onChange={e => setFilter('status', e.target.value as StatusFilter)}
                  >
                    <option value="all">All</option>
                    <option value="open">Open</option>
                    <option value="closed">Closed</option>
                    <option value="win">Wins</option>
                    <option value="loss">Losses</option>
                  </select>
                </div>
                <div className="field">
                  <label>From</label>
                  <input type="date" value={filters.from} onChange={e => setFilter('from', e.target.value)} />
                </div>
                <div className="field">
                  <label>To</label>
                  <input type="date" value={filters.to} onChange={e => setFilter('to', e.target.value)} />
                </div>
              </div>
              {hasFilters && (
                <div className="filter-summary">
                  <span>Showing {visibleTrades.length} of {trades.length} trades</span>
                  <button className="btn-ghost" onClick={() => setFilters(EMPTY_FILTERS)}>Clear filters</button>
                </div>
              )}
            </div>

            {visibleTrades.length === 0 ? (
              <p className="empty-state">No trades match these filters.</p>
            ) : (
              <>
                <StatsBar trades={visibleTrades} />
                <Suspense fallback={<p className="chart-card chart-empty">Loading charts…</p>}>
                  <Charts trades={visibleTrades} />
                </Suspense>
                <div className="table-wrap">
                  <table className="trades-table">
                    <thead>
                      <tr>
                        <th>Symbol</th>
                        <th>Side</th>
                        <th>Qty</th>
                        <th>Entry</th>
                        <th>Exit</th>
                        <th>P&amp;L</th>
                        <th>Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleTrades.map(trade => (
                        <tr key={trade.id} className="clickable-row" onClick={() => setSelectedTrade(trade)}>
                          <td className="td-symbol">{trade.symbol}</td>
                          <td className={`td-side ${trade.side}`}>{trade.side}</td>
                          <td>{trade.quantity}</td>
                          <td>{formatPrice(trade.entry_price)}</td>
                          <td>{formatPrice(trade.exit_price)}</td>
                          <td className={`td-pnl ${trade.pnl === null ? '' : trade.pnl >= 0 ? 'positive' : 'negative'}`}>
                            {formatPnl(trade.pnl)}
                          </td>
                          <td>{formatDate(trade.entry_date)}</td>
                          <td>
                            <span className={`badge ${trade.exit_price !== null ? 'closed' : 'open'}`}>
                              {trade.exit_price !== null ? 'Closed' : 'Open'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </>
        )}
      </main>
    </div>
  )
}
