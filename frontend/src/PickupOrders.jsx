import React, { useEffect, useRef, useState } from 'react'
import { Bell, BookOpen, CalendarDays, Check, MapPin, Package } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api, peso } from './api'
import './pickup-orders.css'

const pickupLocation = import.meta.env.VITE_PICKUP_LOCATION?.trim() || 'Campus Bookstore'
const pickupDate = new Intl.DateTimeFormat('en-PH', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Manila',
})
const orderDate = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' })

const stages = [
  { status: 'paid', label: 'Payment confirmed' },
  { status: 'processing', label: 'Preparing', action: 'Start preparing' },
  { status: 'ready', label: 'Ready for Pickup', action: 'Mark ready for pickup' },
  { status: 'completed', label: 'Claimed', action: 'Mark claimed' },
]

function stageIndex(order) {
  if (order.payment_status !== 'paid' || order.status === 'cancelled') return -1
  return Math.max(0, stages.findIndex(stage => stage.status === order.status))
}

function orderNumber(order) {
  return order.request_reference_number || order.id.slice(0, 8)
}

function schedule(slot) {
  if (!slot?.starts_at) return 'No schedule selected'
  const start = new Date(slot.starts_at)
  const end = new Date(slot.ends_at)
  if (!Number.isFinite(start.getTime())) return 'No schedule selected'
  return end > start ? pickupDate.formatRange(start, end) : pickupDate.format(start)
}

function PickupSchedule({ order }) {
  return (
    <dl className="pickup-schedule">
      <dt><CalendarDays size={16} aria-hidden="true" /> Schedule</dt>
      <dd>{schedule(order.pickup_slots)}</dd>
      <dt><MapPin size={16} aria-hidden="true" /> Location</dt>
      <dd>{pickupLocation}</dd>
    </dl>
  )
}

export function CustomerOrder({ order, showDetailsLink = false }) {
  const activeStage = stageIndex(order)
  const paymentStatus = order.payment_status || 'pending'
  const isReady = activeStage >= 0 && order.status === 'ready'
  const cancelled = order.status === 'cancelled'
  const created = new Date(order.created_at)

  return (
    <article className="order-row pickup-order-card">
      <div className="order-symbol"><Package size={24} aria-hidden="true" /></div>
      <div className="order-main">
        <h3>Order #{orderNumber(order)}</h3>
        <p>{order.order_items?.map(item => `${item.products?.name || 'Book'} ×${item.quantity}`).join(', ') || 'Campus books'}</p>
        {Number.isFinite(created.getTime()) && <small>{orderDate.format(created)}</small>}
      </div>
      <div className="order-end">
        <strong>{peso(order.total)}</strong>
        <span className={`status-pill status-${paymentStatus}`}>Payment: {paymentStatus}</span>
        {cancelled && <span className="status-pill status-cancelled">Order cancelled</span>}
        {showDetailsLink && <Link className="secondary-btn" to={`/orders/${encodeURIComponent(order.id)}`}>
          Order details
        </Link>}
        <Link className="secondary-btn" to={`/payment/status?orderId=${encodeURIComponent(order.id)}`}>
          Payment details
        </Link>
      </div>

      {!cancelled && (
        <section className="pickup-order-tracker" aria-labelledby={`pickup-${order.id}`}>
          <h4 id={`pickup-${order.id}`}>Campus pickup</h4>
          <div role="status">
            {isReady && (
              <p className="pickup-ready-notice">
                <Bell size={17} aria-hidden="true" />
                Your order is ready for pickup.
              </p>
            )}
          </div>
          <ol className="pickup-progress" aria-label="Pickup progress">
            {stages.map((stage, index) => (
              <li key={stage.status} aria-current={index === activeStage ? 'step' : undefined}
                className={index < activeStage ? 'pickup-stage-complete' : undefined}>
                <span className="pickup-step" aria-hidden="true">
                  {index < activeStage ? <Check size={13} /> : index + 1}
                </span>
                {stage.label}
              </li>
            ))}
          </ol>
          <PickupSchedule order={order} />
        </section>
      )}
    </article>
  )
}

export function CustomerOrders({ token, onBrowse }) {
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let active = true
    let inFlight = false
    async function loadOrders() {
      if (inFlight || document.hidden) return
      inFlight = true
      try {
        const data = await api('/orders/mine', { token })
        if (!Array.isArray(data)) throw new Error('Order history is unavailable.')
        if (active) {
          setOrders(data)
          setError('')
        }
      } catch (err) {
        if (active) setError(err.message || 'Could not refresh your orders.')
      } finally {
        inFlight = false
      }
    }

    loadOrders()
    const timer = window.setInterval(loadOrders, 15000)
    document.addEventListener('visibilitychange', loadOrders)
    return () => {
      active = false
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', loadOrders)
    }
  }, [token, refresh])

  return (
    <div className="orders-list">
      {error && (
        <div className="pickup-load-status">
          <p role="alert">{error}</p>
          <button className="secondary-btn" type="button" onClick={() => setRefresh(value => value + 1)}>
            Refresh orders
          </button>
        </div>
      )}
      {orders === null && !error && <p role="status">Loading your orders…</p>}
      {orders?.map(order => <CustomerOrder key={order.id} order={order} showDetailsLink />)}
      {orders?.length === 0 && !error && (
        <div className="empty-state">
          <BookOpen size={36} aria-hidden="true" />
          <h3>No orders yet</h3>
          <button className="secondary-btn" type="button" onClick={onBrowse}>Explore books</button>
        </div>
      )}
    </div>
  )
}

export function AdminPickupOrder({ order, onStatusChange }) {
  const updating = useRef(false)
  const [busy, setBusy] = useState(false)
  const activeStage = stageIndex(order)
  const nextStage = activeStage >= 0 ? stages[activeStage + 1] : undefined
  const final = order.status === 'completed' || order.status === 'cancelled'
  const statusLabel = stages[activeStage]?.label || (order.status === 'cancelled' ? 'Cancelled' : 'Awaiting payment')

  async function update(status) {
    if (updating.current) return
    updating.current = true
    setBusy(true)
    try {
      await onStatusChange(order.id, status)
    } finally {
      updating.current = false
      setBusy(false)
    }
  }

  return (
    <article className="order-row pickup-admin-order">
      <div className="order-symbol"><Package size={22} aria-hidden="true" /></div>
      <div className="order-main">
        <h3>{order.users?.full_name || 'Customer'} · {orderNumber(order)}</h3>
        <p>{order.order_items?.map(item => item.products?.name || 'Book').join(', ')}</p>
        {!final && <PickupSchedule order={order} />}
      </div>
      <div className="order-end">
        <strong>{peso(order.total)}</strong>
        <span className={`status-pill status-${order.status}`}>{statusLabel}</span>
        {nextStage && (
          <button className="primary-btn" type="button" disabled={busy} onClick={() => update(nextStage.status)}>
            {busy ? 'Updating…' : nextStage.action}
          </button>
        )}
        {!final && (
          <button className="pickup-cancel-order" type="button" disabled={busy} onClick={() => {
            if (window.confirm('Cancel this order?')) update('cancelled')
          }}>
            Cancel order
          </button>
        )}
      </div>
    </article>
  )
}
