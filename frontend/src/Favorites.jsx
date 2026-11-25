import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Heart } from 'lucide-react'
import { api } from './api'
import './favorites.css'

const path = '/auth/favorites'
const emptyView = { token: '', products: [], loading: false, pending: [], error: '' }

export function useFavorites(token) {
  const sessionRef = useRef(null)
  const [view, setView] = useState(emptyView)

  const refresh = useCallback(async () => {
    const session = sessionRef.current
    if (!session || session.loading || session.pending.size) return
    session.loading = true
    setView(current => ({
      ...(current.token === session.token ? current : emptyView),
      token: session.token, loading: true, error: '',
    }))
    try {
      const products = await api(path, { token: session.token })
      if (!Array.isArray(products)) throw new Error('Favorites are temporarily unavailable.')
      if (sessionRef.current !== session) return
      session.loaded = true
      setView(current => ({ ...current, products }))
    } catch (error) {
      if (sessionRef.current === session) setView(current => ({ ...current, error: error.message }))
    } finally {
      session.loading = false
      if (sessionRef.current === session) setView(current => ({ ...current, loading: false }))
    }
  }, [])

  useEffect(() => {
    if (!token) return
    const session = { token, loading: false, loaded: false, pending: new Set() }
    sessionRef.current = session
    refresh()
    return () => { sessionRef.current = null }
  }, [token, refresh])

  async function toggle(productId, saved) {
    const session = sessionRef.current
    if (!session || session.token !== token || session.loading || session.pending.has(productId)) return null
    if (!session.loaded) throw new Error('Open My Favorites and retry loading your saved books.')

    session.pending.add(productId)
    setView(current => ({ ...current, pending: [...session.pending] }))
    try {
      const product = await api(`${path}/${encodeURIComponent(productId)}`, {
        method: saved ? 'DELETE' : 'PUT', token,
      })
      if (sessionRef.current !== session) return null
      if (!saved && product?.id !== productId) throw new Error('Refresh My Favorites to check this saved book.')
      setView(current => {
        const otherProducts = current.products.filter(item => item.id !== productId)
        return { ...current, products: saved ? otherProducts : [product, ...otherProducts] }
      })
      return !saved
    } finally {
      session.pending.delete(productId)
      if (sessionRef.current === session) setView(current => ({ ...current, pending: [...session.pending] }))
    }
  }

  const current = view.token === token ? view : emptyView
  return { ...current, loading: !!token && (view.token !== token || view.loading), refresh, toggle }
}

export function FavoriteButton({ product, saved, disabled, onToggle }) {
  return (
    <button className="favorite-heart" type="button" aria-label={`Favorite ${product.name}`} aria-pressed={saved}
      title={saved ? 'Remove from favorites' : 'Save to favorites'} disabled={disabled} onClick={() => onToggle(product)}>
      <Heart size={21} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
    </button>
  )
}
