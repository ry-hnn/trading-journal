import { useState } from 'react'
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, Cell, LabelList,
  XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine,
} from 'recharts'
import { tagList, localDay } from '../utils/trades'
import type { Trade } from '../types'

// SVG attributes can't read CSS variables reliably, so these mirror index.css
const GAIN = '#16a34a'      // --success
const LOSS = '#dc2626'      // --danger
const LINE = '#2563eb'      // --primary
const GRID = '#e2e8f0'      // --border
const BASELINE = '#94a3b8'  // a step darker than the grid, for the $0 line
const TICK = { fill: '#64748b', fontSize: 12 } // --text-muted

// Signed dollars: +$1,234.50 / -$80.00
const money = (n: number) =>
  `${n > 0 ? '+' : n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

// Axis ticks: full numbers under 10,000, compact above ($12K)
const axisMoney = (n: number) =>
  `${n < 0 ? '-' : ''}$${Math.abs(n) >= 10_000
    ? Intl.NumberFormat(undefined, { notation: 'compact' }).format(Math.abs(n))
    : Math.abs(n).toLocaleString()}`

// "2026-05" -> "May 2026"
const monthLabel = (key: string) => {
  const [year, month] = key.split('-').map(Number)
  return new Date(year, month - 1).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
}

// Trades logged with an exit price but no exit date fall back to their entry date
const closeDay = (t: Trade) => localDay(t.exit_date ?? t.entry_date)

// Sums P&L per key; a trade with several keys (tags) counts toward each
const sumPnl = (trades: Trade[], keysOf: (t: Trade) => string[]) => {
  const totals = new Map<string, number>()
  trades.forEach(t => keysOf(t).forEach(k => totals.set(k, (totals.get(k) ?? 0) + t.pnl!)))
  return [...totals].map(([key, pnl]) => ({ key, pnl }))
}

const tooltipProps = {
  formatter: (value: unknown) => money(Number(value)),
  contentStyle: { borderRadius: 8, border: `1px solid ${GRID}`, fontSize: 13 },
  cursor: { fill: 'rgba(100, 116, 139, 0.08)' },
}

export default function Charts({ trades }: { trades: Trade[] }) {
  const [groupBy, setGroupBy] = useState<'tag' | 'symbol'>('tag')

  const closed = trades
    .filter(t => t.pnl !== null)
    .sort((a, b) => closeDay(a).localeCompare(closeDay(b)))

  if (closed.length === 0) {
    return <p className="chart-card chart-empty">Charts appear once you close a trade.</p>
  }

  // Running total at the end of each day that had a closed trade
  let running = 0
  const byDay = new Map<string, number>()
  closed.forEach(t => byDay.set(closeDay(t), (running += t.pnl!)))
  const cumulative = [...byDay].map(([day, pnl]) => ({ day, pnl }))

  const monthly = sumPnl(closed, t => [closeDay(t).slice(0, 7)])
    .sort((a, b) => a.key.localeCompare(b.key))

  const grouped = sumPnl(closed, t =>
    groupBy === 'symbol' ? [t.symbol] : tagList(t).length ? tagList(t) : ['No tag'],
  ).sort((a, b) => b.pnl - a.pnl)

  // Bars: green up/right for gains, red down/left for losses. Direction and the +/- sign carry
  // the meaning too, since red and green look alike to colorblind users.
  // Recharts measures bar corners from the tip, so radius rounds only the tip for both signs.
  const colorBySign =(rows: { key: string; pnl: number }[]) =>
    rows.map(r => <Cell key={r.key} fill={r.pnl >= 0 ? GAIN : LOSS} />)

  return (
    <div className="charts">
      <section className="chart-card wide">
        <h3 className="chart-title">Cumulative P&amp;L</h3>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={cumulative} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis dataKey="day" tick={TICK} tickLine={false} axisLine={false}
              tickFormatter={d => new Date(`${d}T00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} />
            <YAxis tick={TICK} tickLine={false} axisLine={false} tickFormatter={axisMoney} width={64} />
            <ReferenceLine y={0} stroke={BASELINE} />
            <Tooltip {...tooltipProps} cursor={{ stroke: BASELINE }}
              labelFormatter={d => new Date(`${d}T00:00`).toLocaleDateString(undefined, { dateStyle: 'medium' })} />
            <Line dataKey="pnl" name="Cumulative P&L" stroke={LINE} strokeWidth={2}
              dot={false} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} />
          </LineChart>
        </ResponsiveContainer>
      </section>

      <section className="chart-card">
        <h3 className="chart-title">P&amp;L by month</h3>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={monthly} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis dataKey="key" tick={TICK} tickLine={false} axisLine={false} tickFormatter={monthLabel} />
            <YAxis tick={TICK} tickLine={false} axisLine={false} tickFormatter={axisMoney} width={64} />
            <ReferenceLine y={0} stroke={BASELINE} />
            <Tooltip {...tooltipProps} labelFormatter={k => monthLabel(String(k))} />
            <Bar dataKey="pnl" name="P&L" maxBarSize={24} radius={[4, 4, 0, 0]}>
              {colorBySign(monthly)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </section>

      <section className="chart-card">
        <div className="chart-header">
          <h3 className="chart-title">P&amp;L by {groupBy}</h3>
          <select value={groupBy} onChange={e => setGroupBy(e.target.value as 'tag' | 'symbol')}>
            <option value="tag">By tag</option>
            <option value="symbol">By symbol</option>
          </select>
        </div>
        {/* Grows with the number of rows instead of squeezing them */}
        <ResponsiveContainer width="100%" height={grouped.length * 34 + 40}>
          <BarChart data={grouped} layout="vertical" margin={{ top: 0, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={GRID} horizontal={false} />
            {/* Room for the value labels past each bar tip: right of gains, left of losses */}
            <XAxis type="number" tick={TICK} tickLine={false} axisLine={false} tickFormatter={axisMoney}
              padding={{ left: grouped.some(r => r.pnl < 0) ? 76 : 0, right: grouped.some(r => r.pnl > 0) ? 76 : 0 }} />
            <YAxis type="category" dataKey="key" tick={TICK} tickLine={false} axisLine={false} width={90} />
            <ReferenceLine x={0} stroke={BASELINE} />
            <Tooltip {...tooltipProps} />
            <Bar dataKey="pnl" name="P&L" maxBarSize={24} radius={[0, 4, 4, 0]}>
              {colorBySign(grouped)}
              <LabelList dataKey="pnl" position="right" formatter={(v: unknown) => money(Number(v))}
                style={{ fill: '#1e293b', fontSize: 12 }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </section>
    </div>
  )
}
