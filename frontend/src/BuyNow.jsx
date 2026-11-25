import React, { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { api, peso } from './api'
import VoucherPicker from './VoucherPicker.jsx'
import './buy-now.css'

const pickupDate = new Intl.DateTimeFormat('en-PH', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Manila',
})

export function PickupSlotOptions({ slots }) {
  return slots.filter(slot => slot.is_active && slot.reserved_count < slot.capacity
    && new Date(slot.starts_at) > new Date())
    .map(slot => <option key={slot.id} value={slot.id}>{pickupDate.format(new Date(slot.starts_at))}</option>)
}

export default function BuyNow({ product, token, onCheckout, onClose }) {
  const dialog = useRef(null)
  const submitting = useRef(false)
  const attempt = useRef(null)
  const [quantity, setQuantity] = useState('1')
  const [voucher, setVoucher] = useState('')
  const [pickupSlotId, setPickupSlotId] = useState('')
  const [slots, setSlots] = useState([])
  const [loadingSlots, setLoadingSlots] = useState(true)
  const [slotIssue, setSlotIssue] = useState('')
  const [slotRefresh, setSlotRefresh] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const maxQuantity = Math.min(99, Number(product.stock))

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  useEffect(() => {
    let active = true
    setLoadingSlots(true)
    setSlotIssue('')
    api('/pickup/slots')
      .then(data => {
        if (active) setSlots(Array.isArray(data) ? data : [])
      })
      .catch(() => { if (active) setSlotIssue('Pickup schedules are unavailable.') })
      .finally(() => { if (active) setLoadingSlots(false) })
    return () => { active = false }
  }, [slotRefresh])

  function close() {
    if (!submitting.current) onClose()
  }

  async function submit(event) {
    event.preventDefault()
    if (submitting.current) return

    const number = Number(quantity)
    if (!Number.isInteger(number) || number < 1 || number > maxQuantity) {
      setError('Choose a quantity within the available stock.')
      return
    }

    const payload = {
      productId: product.id,
      quantity: number,
      couponCode: voucher.trim() || null,
      pickupSlotId: pickupSlotId || null,
    }
    const selection = JSON.stringify(payload)
    if (attempt.current?.selection !== selection) {
      attempt.current = { selection, key: crypto.randomUUID() }
    }

    submitting.current = true
    setBusy(true)
    setError('')
    try {
      await onCheckout({ ...payload, idempotencyKey: attempt.current.key })
    } catch (error) {
      setError(error.message)
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  const number = Number(quantity)
  const validQuantity = Number.isInteger(number) && number >= 1 && number <= maxQuantity
  const voucherItems = validQuantity ? [{ productId: product.id, quantity: number }] : []
  const subtotal = validQuantity ? Number(product.price) * number : 0
  return (
    <dialog className="modal buy-now-dialog" ref={dialog} aria-labelledby="buy-now-title"
      onCancel={event => { event.preventDefault(); close() }}>
      <button className="icon-button modal-close" type="button" aria-label="Close Buy Now"
        onClick={close} disabled={busy}><X size={20} aria-hidden="true" /></button>
      <h2 id="buy-now-title" className="modal-title">Buy Now</h2>
      <div className="buy-now-product">
        <strong>{product.name}</strong>
        <span>{peso(product.price)} each</span>
      </div>
      <form className="buy-now-form" onSubmit={submit}>
        <label className="field-label">
          Quantity
          <input type="number" required min="1" max={maxQuantity} step="1" inputMode="numeric" autoFocus
            value={quantity} onChange={event => setQuantity(event.target.value)} disabled={busy} />
        </label>
        <label className="field-label">
          Pickup schedule (optional)
          <select value={pickupSlotId} onChange={event => setPickupSlotId(event.target.value)}
            disabled={busy || loadingSlots || !!slotIssue}>
            <option value="">{loadingSlots ? 'Loading pickup schedules…' : 'No pickup slot selected'}</option>
            <PickupSlotOptions slots={slots} />
          </select>
        </label>
        {slotIssue && (
          <div className="buy-now-slot-issue">
            <span role="status">{slotIssue}</span>
            <button className="secondary-btn" type="button" disabled={busy}
              onClick={() => setSlotRefresh(value => value + 1)}>Retry schedules</button>
          </div>
        )}
        <VoucherPicker token={token} items={voucherItems} subtotal={subtotal}
          code={voucher} onCodeChange={setVoucher} disabled={busy} />
        <p className="checkout-note">Vouchers and discounts are verified at checkout.</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-btn full" type="submit" disabled={busy}>
          {busy ? 'Preparing your checkout…' : 'Continue to Maya Checkout'}
        </button>
      </form>
    </dialog>
  )
}
