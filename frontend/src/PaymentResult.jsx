import React, { useEffect, useRef, useState } from 'react'
import { AlertCircle, Check, Clock3 } from 'lucide-react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { api, peso } from './api'
import './payment-result.css'

export const paymentResultPaths = [
  '/payment/success',
  '/payment/failure',
  '/payment/cancel',
  '/payment/cancelled',
  '/payment/status',
]
const retryable = new Set(['unpaid', 'failed', 'expired', 'cancelled'])
const pickupFormat = new Intl.DateTimeFormat('en-PH', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Asia/Manila',
})

function canRetry(order) {
  return order?.status === 'pending' && retryable.has(order.payment_status)
}

function describeOrder(order, returnedFromCancel) {
  if (order?.payment_status === 'paid') {
    return {
      title: 'Payment confirmed',
      copy: 'Your payment has been received.',
      tone: 'paid',
      Icon: Check,
    }
  }
  if (order?.status === 'cancelled') {
    return {
      title: 'Order cancelled',
      copy: 'Open My Orders to review this order.',
      tone: 'failed',
      Icon: AlertCircle,
    }
  }
  if (order?.payment_status === 'cancelled' || (order?.payment_status === 'expired' && returnedFromCancel)) {
    return {
      title: 'Checkout cancelled',
      copy: 'You can try paying for this order again.',
      tone: 'failed',
      Icon: AlertCircle,
    }
  }
  if (order?.payment_status === 'failed' || order?.payment_status === 'expired') {
    return {
      title: order.payment_status === 'expired' ? 'Checkout expired' : 'Payment unsuccessful',
      copy: 'You can try paying for this order again.',
      tone: 'failed',
      Icon: AlertCircle,
    }
  }
  if (order?.payment_status === 'unpaid') {
    return {
      title: 'Order awaiting payment',
      copy: 'You can open Maya Checkout to pay for this order.',
      tone: 'pending',
      Icon: Clock3,
    }
  }
  return {
    title: 'Payment confirmation pending',
    copy: 'CampusShelf is waiting for the payment update. You can check again or view My Orders.',
    tone: 'pending',
    Icon: Clock3,
  }
}

async function verifyMayaOrder(order, token, signal) {
  const verified = await api(`/payments/maya/verify/${encodeURIComponent(order.id)}`, {
    method: 'POST', token, signal,
  })
  if (verified?.id !== order.id || !verified.payment_status || !verified.status) {
    throw new Error('Verified payment status is unavailable.')
  }
  return {
    ...order,
    payment_status: verified.payment_status,
    status: verified.status,
    paid_at: verified.paid_at,
  }
}

export default function PaymentResult({ token, onSignIn, onOrders, onHome }) {
  const [searchParams] = useSearchParams()
  const { pathname } = useLocation()
  const orderId = searchParams.get('orderId')?.trim()
  const returnedFromCancel = /^\/payment\/(cancel|cancelled)\/?$/i.test(pathname)
  const orderPath = orderId ? `/orders/${encodeURIComponent(orderId)}` : null
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(Boolean(orderPath && token))
  const [readError, setReadError] = useState('')
  const [retryError, setRetryError] = useState('')
  const [retrying, setRetrying] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const manualCheck = useRef(null)
  const openingCheckout = useRef(false)

  useEffect(() => {
    if (!token || !orderPath || retrying) return

    const controller = new AbortController()
    let timer
    async function check(attempt = 0) {
      if (attempt === 0) {
        setLoading(true)
        setReadError('')
      }
      try {
        let current = await api(orderPath, { token, signal: controller.signal })
        if (current?.id !== orderId) throw new Error('Order details are unavailable.')
        if (controller.signal.aborted) return

        const requested = attempt === 0 ? manualCheck.current : null
        if (requested) manualCheck.current = null
        if (requested?.orderId === orderId && requested.token === token &&
            current.payment_provider === 'maya' && current.payment_status === 'pending') {
          try {
            current = await verifyMayaOrder(current, token, controller.signal)
          } catch (error) {
            if (!controller.signal.aborted) {
              setRetryError(error.message || 'Could not verify this Maya payment.')
            }
          }
        }

        if (controller.signal.aborted) return
        setOrder(current)
        if (current.status === 'pending' && current.payment_status === 'pending' && attempt < 5) {
          timer = setTimeout(() => check(attempt + 1), 3000)
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setOrder(null)
          setReadError(error.message || 'Could not check your payment.')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    check()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [orderId, orderPath, refresh, retrying, token])

  function checkAgain() {
    setRetryError('')
    manualCheck.current = { orderId, token }
    setRefresh(value => value + 1)
  }

  async function retryPayment() {
    if (openingCheckout.current || !token || !orderPath || !canRetry(order)) return
    openingCheckout.current = true
    setRetrying(true)
    setRetryError('')
    try {
      const current = await api(orderPath, { token })
      if (!current || current.id !== orderId) throw new Error('Order details are unavailable.')
      setOrder(current)
      if (canRetry(current)) {
        const payment = await api(`/payments/maya/checkout/${encodeURIComponent(orderId)}`, { method: 'POST', token })
        if (!payment?.redirectUrl) throw new Error('Maya did not return a checkout link.')
        window.location.assign(payment.redirectUrl)
        return
      }
    } catch (error) {
      setRetryError(error.message || 'Could not reopen Maya Checkout.')
    }
    openingCheckout.current = false
    setRetrying(false)
  }

  const { title, copy, tone, Icon } = describeOrder(order, returnedFromCancel)
  const pickup = order?.pickup_slots
  const pickupTime = pickup?.starts_at ? new Date(pickup.starts_at) : null

  return (
    <main className="payment-result">
      <section className="payment-result-card" aria-labelledby="payment-title">
        <div className={`payment-result-icon payment-result-icon--${tone}`}>
          <Icon size={30} aria-hidden="true" />
        </div>
        <div role="status">
          <h1 id="payment-title">
            {!orderPath ? 'Find your order' : !token ? 'Sign in to check payment' :
              loading ? 'Checking payment…' : readError ? 'Payment status unavailable' : title}
          </h1>
          <p>
            {!orderPath ? 'Open My Orders to check the payment for your purchase.' :
              !token ? 'Sign in to the CampusShelf account you used to place the order.' :
                loading ? 'Checking the latest status of your order.' :
                  readError ? 'Check again or sign in with the account used at checkout.' : copy}
          </p>
        </div>

        {order && (
          <dl className="payment-result-details">
            <dt>Order number</dt>
            <dd>{order.request_reference_number || order.id.slice(0, 8)}</dd>
            <dt>Total</dt>
            <dd>{peso(order.total)}</dd>
            {pickupTime && Number.isFinite(pickupTime.getTime()) && (
              <>
                <dt>Campus pickup</dt>
                <dd>{pickupFormat.format(pickupTime)}</dd>
              </>
            )}
          </dl>
        )}

        {(readError || retryError) && <p className="payment-result-error" role="alert">{readError || retryError}</p>}

        <div className="payment-result-actions">
          {orderPath && (!token || readError) && (
            <button className="primary-btn" type="button" onClick={onSignIn}>Sign in</button>
          )}
          {canRetry(order) && !loading && (
            <button className="primary-btn" type="button" disabled={retrying} onClick={retryPayment}>
              {retrying ? 'Opening Maya…' : 'Retry Payment'}
            </button>
          )}
          {orderPath && token && order?.payment_status !== 'paid' && (
            <button className="secondary-btn" type="button" disabled={loading || retrying}
              onClick={checkAgain}>
              Check Again
            </button>
          )}
          <button className="secondary-btn" type="button" onClick={onOrders}>My Orders</button>
        </div>
        <button className="payment-result-home" type="button" onClick={onHome}>Back to CampusShelf</button>
      </section>
    </main>
  )
}
