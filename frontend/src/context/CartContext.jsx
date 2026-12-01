import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import { useAuth } from '../hooks/useAuth'

export const CartContext = createContext(null)

const emptyCart = { items: [] }
const storageKey = userId => `campusshelf_cart_${userId}`

function readCachedCart(userId) {
  if (!userId) return emptyCart
  try {
    const cached = JSON.parse(sessionStorage.getItem(storageKey(userId)))
    if (Array.isArray(cached?.items)) {
      return {
        items: cached.items.filter(item =>
          typeof item?.product_id === 'string' && Number.isInteger(item.quantity) && item.quantity > 0),
      }
    }
  } catch {
    // The API can still supply the cart if browser storage is unavailable.
  }
  return emptyCart
}

function cacheConfirmedCart(userId, cart) {
  if (!userId) return
  try {
    sessionStorage.setItem(storageKey(userId), JSON.stringify({ items: cart.items }))
  } catch {
    // A storage failure does not invalidate a successful cart response.
  }
}

export function CartProvider({ children }) {
  const { token, user } = useAuth()
  const customerToken = user?.role === 'customer' ? token : ''
  const customerId = customerToken ? user.id : null
  const scope = useMemo(() => {
    const initialCart = readCachedCart(customerId)
    return { cart: initialCart, initialCart, read: null, change: null }
  }, [customerToken, customerId])
  const [snapshot, setSnapshot] = useState(null)

  const publish = useCallback(cart => {
    scope.cart = cart
    setSnapshot({ scope, cart, isSaving: Boolean(scope.change) })
  }, [scope])

  const accept = useCallback(data => {
    const cart = Array.isArray(data?.items) ? data : emptyCart
    cacheConfirmedCart(customerId, cart)
    publish(cart)
  }, [customerId, publish])

  const refreshCart = useCallback(({ fresh = false } = {}) => {
    if (!customerToken || scope.change || !navigator.onLine) return
    if (scope.read && !fresh) return scope.read.result
    scope.read?.controller.abort()

    const controller = new AbortController()
    const result = api('/cart', { token: customerToken, signal: controller.signal })
      .then(data => {
        if (!controller.signal.aborted) accept(data)
      })
      .catch(error => {
        if (!controller.signal.aborted && [401, 403, 404].includes(error.status)) accept(emptyCart)
      })
      .finally(() => {
        if (scope.read?.controller === controller) scope.read = null
      })
    scope.read = { controller, result }
    return result
  }, [accept, customerToken, scope])

  useEffect(() => {
    refreshCart()
    const reconnect = () => refreshCart()
    window.addEventListener('online', reconnect)
    return () => {
      window.removeEventListener('online', reconnect)
      scope.read?.controller.abort()
      scope.change?.abort()
      scope.read = null
      scope.change = null
    }
  }, [refreshCart, scope])

  const changeCart = useCallback(async (path, method, update) => {
    if (!customerToken || scope.change) return false
    if (!navigator.onLine) throw new Error('Reconnect to update your book bag.')

    const controller = new AbortController()
    scope.change = controller
    let before = scope.cart
    publish(before)

    try {
      await scope.read?.result
      if (controller.signal.aborted) return false
      before = scope.cart
      const { cart, body } = update(before)
      publish(cart)
      const data = await api(path, { method, body, token: customerToken, signal: controller.signal })
      if (controller.signal.aborted) return false
      accept(data)
      return true
    } catch (error) {
      if (controller.signal.aborted) return false
      publish(before)
      throw error
    } finally {
      if (!controller.signal.aborted) {
        scope.change = null
        publish(scope.cart)
      }
    }
  }, [accept, customerToken, publish, scope])

  function changeQuantity(productId, delta, product) {
    return changeCart(`/cart/${encodeURIComponent(productId)}`, 'PATCH', cart => {
      const current = cart.items.find(item => item.product_id === productId)
      const quantity = Math.max(0, (current?.quantity || 0) + delta)
      const items = cart.items.filter(item => item.product_id !== productId || quantity > 0)
        .map(item => item.product_id === productId ? { ...item, quantity } : item)

      if (!current && quantity > 0 && product) {
        items.push({ id: productId, product_id: productId, quantity, products: product })
      }
      return { cart: { ...cart, items }, body: { quantity } }
    })
  }

  const clearCart = () => changeCart('/cart', 'DELETE', () => ({ cart: emptyCart }))
  const current = snapshot?.scope === scope ? snapshot : { cart: scope.initialCart, isSaving: false }

  return (
    <CartContext.Provider value={{
      cart: current.cart, isSaving: current.isSaving, refreshCart, changeQuantity, clearCart,
    }}>
      {children}
    </CartContext.Provider>
  )
}
