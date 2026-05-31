import { useState, useEffect } from 'react'
import { api } from '../api/client'
import type { Trade } from '../types'

interface Props {
  trade: Trade
  onClose: () => void
  onUpdate: (updated: Trade) => void
  onDelete: (id: number) => void
}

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

function toDatetimeLocal(iso: string) {
  return new Date(iso).toISOString().slice(0, 16)
}

export default function TradeModal({ trade, onClose, onUpdate, onDelete }: Props) {
  const isOpen = trade.exit_price === null

  const [exitPrice, setExitPrice] = useState(trade.exit_price?.toString() ?? '')
  const [exitDate, setExitDate] = useState(trade.exit_date ? toDatetimeLocal(trade.exit_date) : new Date().toISOString().slice(0, 16))
  const [notes, setNotes] = useState(trade.notes ?? '')
  const [tags, setTags] = useState(trade.tags ?? '')

  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  // Close on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function handleSave(e: { preventDefault(): void }) {
    e.preventDefault()
    setSaveError('')
    setIsSaving(true)
    try {
      const payload: Record<string, unknown> = {
        notes: notes || null,
        tags: tags || null,
      }
      if (exitPrice) {
        payload.exit_price = Number(exitPrice)
        payload.exit_date = new Date(exitDate).toISOString()
      }
      const updated = await api.patch<Trade>(`/trades/${trade.id}`, payload)
      onUpdate(updated)
      onClose()
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete() {
    setIsDeleting(true)
    try {
      await api.delete(`/trades/${trade.id}`)
      onDelete(trade.id)
      onClose()
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to delete')
      setIsDeleting(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={e => e.stopPropagation()}>

        {/* Header */}
        <div className="modal-header">
          <div className="modal-title-row">
            <span className="modal-symbol">{trade.symbol}</span>
            <span className={`td-side ${trade.side}`}>{trade.side}</span>
            <span className={`badge ${isOpen ? 'open' : 'closed'}`}>
              {isOpen ? 'Open' : 'Closed'}
            </span>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        {/* Details */}
        <div className="modal-section">
          <p className="modal-section-label">Trade Details</p>
          <div className="modal-details-grid">
            <div><span className="detail-label">Qty</span><span>{trade.quantity}</span></div>
            <div><span className="detail-label">Entry</span><span>{formatPrice(trade.entry_price)}</span></div>
            <div><span className="detail-label">Entry Date</span><span>{formatDate(trade.entry_date)}</span></div>
            {!isOpen && (
              <>
                <div><span className="detail-label">Exit</span><span>{formatPrice(trade.exit_price)}</span></div>
                <div><span className="detail-label">Exit Date</span><span>{trade.exit_date ? formatDate(trade.exit_date) : '—'}</span></div>
                <div>
                  <span className="detail-label">P&amp;L</span>
                  <span className={`td-pnl ${trade.pnl !== null ? (trade.pnl >= 0 ? 'positive' : 'negative') : ''}`}>
                    {formatPnl(trade.pnl)}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Edit form */}
        <form onSubmit={handleSave}>
          {isOpen && (
            <div className="modal-section">
              <p className="modal-section-label">Close Trade <span className="optional">optional</span></p>
              <div className="modal-form-grid">
                <div className="field">
                  <label>Exit Price</label>
                  <input
                    type="number" min="0" step="any"
                    value={exitPrice}
                    onChange={e => setExitPrice(e.target.value)}
                    placeholder="160.00"
                  />
                </div>
                <div className="field">
                  <label>Exit Date</label>
                  <input
                    type="datetime-local"
                    value={exitDate}
                    onChange={e => setExitDate(e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          <div className="modal-section">
            <p className="modal-section-label">Notes &amp; Tags</p>
            <div className="modal-form-grid">
              <div className="field">
                <label>Notes</label>
                <input
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Add a note…"
                />
              </div>
              <div className="field">
                <label>Tags</label>
                <input
                  value={tags}
                  onChange={e => setTags(e.target.value)}
                  placeholder="swing, earnings"
                />
              </div>
            </div>
          </div>

          {saveError && <p className="error-msg modal-error">{saveError}</p>}

          <div className="modal-footer">
            <div className="modal-footer-left">
              {!confirmDelete ? (
                <button type="button" className="btn-danger" onClick={() => setConfirmDelete(true)}>
                  Delete
                </button>
              ) : (
                <div className="confirm-delete">
                  <span>Are you sure?</span>
                  <button type="button" className="btn-danger" onClick={handleDelete} disabled={isDeleting}>
                    {isDeleting ? 'Deleting…' : 'Yes, delete'}
                  </button>
                  <button type="button" className="btn-ghost" onClick={() => setConfirmDelete(false)}>
                    Cancel
                  </button>
                </div>
              )}
            </div>
            <div className="modal-footer-right">
              <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={isSaving}>
                {isSaving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>

      </div>
    </div>
  )
}
