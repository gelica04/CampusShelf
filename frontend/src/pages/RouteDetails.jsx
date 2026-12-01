import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, sampleProducts } from '../api'
import { CustomerOrder } from '../PickupOrders.jsx'
import './route-details.css'

function useDetail(path, token) {
  const [value, setValue] = useState(null)

  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    api(path, { token, signal: controller.signal })
      .then(data => {
        if (!controller.signal.aborted) setValue({ path, token, data })
      })
      .catch(error => {
        if (!controller.signal.aborted) setValue({ path, token, error })
      })
    return () => controller.abort()
  }, [path, token])

  return value?.path === path && value.token === token ? value : null
}

export function ProductDetails({ renderProduct }) {
  const { id } = useParams()
  const sample = sampleProducts.find(product => product.id === id)
  const result = useDetail(sample ? null : `/products/${encodeURIComponent(id)}`)
  const product = sample || result?.data
  const available = product && product.is_active !== false

  return (
    <main className="inner-page section-width">
      <Link className="detail-back" to="/products">Back to books</Link>
      {available ? (
        <>
          <div className="inner-title">
            <h1>{product.name}</h1>
            {product.description && <p>{product.description}</p>}
          </div>
          <div className="product-detail-card">{renderProduct(product)}</div>
        </>
      ) : !result ? (
        <p role="status">Loading book details…</p>
      ) : (
        <>
          <h1>{result.error && result.error.status !== 404 ? 'Book details unavailable' : 'Book not found'}</h1>
          {result.error && result.error.status !== 404 && <p role="alert">{result.error.message}</p>}
        </>
      )}
    </main>
  )
}

export function OrderDetails({ token }) {
  const { id } = useParams()
  const result = useDetail(`/orders/${encodeURIComponent(id)}`, token)

  return (
    <main className="inner-page section-width">
      <Link className="detail-back" to="/orders">Back to my orders</Link>
      <div className="inner-title"><h1>Order <em>details.</em></h1></div>
      {!result && <p role="status">Loading order details…</p>}
      {result?.data && <CustomerOrder order={result.data} />}
      {result?.error && <p role="alert">{result.error.message}</p>}
    </main>
  )
}
