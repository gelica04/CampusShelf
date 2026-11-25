import React, { useEffect, useId, useState } from 'react'
import { TicketPercent } from 'lucide-react'
import { api, peso } from './api'
import './voucher-picker.css'

const expiresFormat = new Intl.DateTimeFormat('en-PH', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Manila',
})

function PriceSummary({ subtotal, quote }) {
  return (
    <dl className="voucher-price-summary">
      <div><dt>Subtotal</dt><dd>{peso(quote?.subtotal ?? subtotal)}</dd></div>
      {Number(quote?.voucherDiscount) > 0 && (
        <div><dt>Voucher discount</dt><dd>−{peso(quote.voucherDiscount)}</dd></div>
      )}
      {Number(quote?.studentDiscount) > 0 && (
        <div><dt>Student discount</dt><dd>−{peso(quote.studentDiscount)}</dd></div>
      )}
      <div className="voucher-estimate"><dt>Estimated total</dt><dd>{peso(quote?.total ?? subtotal)}</dd></div>
    </dl>
  )
}

export default function VoucherPicker({ items, subtotal, token, code, onCodeChange, disabled }) {
  const optionsId = useId()
  const request = items.length ? JSON.stringify({ items }) : ''
  const [expanded, setExpanded] = useState(false)
  const [reload, setReload] = useState(0)
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!request || !token) return
    let active = true
    const timer = window.setTimeout(async () => {
      try {
        const data = await api('/orders/voucher-options', { method: 'POST', token, body: JSON.parse(request) })
        if (!data?.standard || !Array.isArray(data.vouchers)) {
          throw new Error('Voucher options are temporarily unavailable.')
        }
        if (active) setResult({ request, token, reload, data })
      } catch (error) {
        if (active) setResult({ request, token, reload, error: error.message })
      }
    }, 150)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [request, token, reload])

  const current = result?.request === request && result.token === token && result.reload === reload ? result : null
  const options = current?.data
  const matchingCode = code.trim().toUpperCase()
  const selected = options?.vouchers.find(voucher => voucher.code.toUpperCase() === matchingCode)
  const selectedQuote = selected?.quote || options?.standard
  const qualifyingText = voucher => `Add ${peso(voucher.amountToQualify)} more to use this voucher.`

  function apply(voucher) {
    onCodeChange(voucher.code)
    setExpanded(false)
  }

  return (
    <div className="voucher-picker">
      <div className="voucher-controls">
        <button className="secondary-btn voucher-toggle" type="button" aria-expanded={expanded}
          aria-controls={optionsId} disabled={disabled || !request} onClick={() => setExpanded(value => !value)}>
          <TicketPercent size={17} aria-hidden="true" /> Select Voucher
        </button>
        {matchingCode && (
          <button className="voucher-text-button" type="button" disabled={disabled} onClick={() => onCodeChange('')}>
            Remove voucher
          </button>
        )}
      </div>
      {expanded && (
        <section className="voucher-options" id={optionsId} aria-label="Available vouchers">
          {!current && <p role="status">Checking available vouchers…</p>}
          {current?.error && (
            <div className="voucher-status">
              <p role="alert">{current.error}</p>
              <button type="button" className="voucher-text-button" disabled={disabled}
                onClick={() => setReload(value => value + 1)}>Try again</button>
            </div>
          )}
          {options?.vouchers.length === 0 && <p>No vouchers are currently available.</p>}
          {options?.vouchers.length > 0 && (
            <ul className="voucher-option-list">
              {options.vouchers.map(voucher => (
                <li className="voucher-option" key={voucher.code}>
                  <div>
                    <strong>{voucher.percentOff === null ? peso(voucher.amountOff) : `${Number(voucher.percentOff)}%`} off</strong>
                    <p>{voucher.code} · Min. spend {peso(voucher.minimumOrder)}</p>
                    {voucher.expiresAt && <p>Ends {expiresFormat.format(new Date(voucher.expiresAt))}</p>}
                    {!voucher.eligible && <p className="voucher-ineligible">{qualifyingText(voucher)}</p>}
                  </div>
                  <button className="secondary-btn" type="button" disabled={disabled || !voucher.eligible}
                    aria-label={`Apply ${voucher.code}`} onClick={() => apply(voucher)}>Apply</button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      <label className="field-label">
        Voucher code (optional)
        <input value={code} placeholder="Enter a code" maxLength={50} disabled={disabled}
          onChange={event => onCodeChange(event.target.value)} />
      </label>
      {matchingCode && (
        <p className={`voucher-feedback${selected?.eligible ? ' voucher-applied' : ''}`} role="status">
          {selected?.eligible ? `${selected.code} applied.` : selected ? qualifyingText(selected)
            : 'Your voucher code will be checked at checkout.'}
        </p>
      )}
      <PriceSummary subtotal={subtotal} quote={selectedQuote} />
    </div>
  )
}
