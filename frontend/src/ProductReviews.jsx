import React, { useEffect, useRef, useState } from 'react'
import { Star, X } from 'lucide-react'
import { api } from './api'
import './product-reviews.css'

const ratings = [1, 2, 3, 4, 5]
const reviewDate = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' })

function summaryText(summary) {
  const count = Number(summary?.review_count || 0)
  return count ? `${Number(summary.rating_average).toFixed(1)} · ${count} ${count === 1 ? 'review' : 'reviews'}` : 'Reviews'
}

export function ProductReviewLink({ product, summary, onOpen }) {
  return (
    <button className="product-review-link" type="button" aria-label={`Reviews for ${product.name}`}
      onClick={() => onOpen(product)}>
      <Star size={15} aria-hidden="true" />
      {summaryText(summary)}
    </button>
  )
}

function ReviewEditor({ path, token, onSaved }) {
  const [initial, setInitial] = useState(undefined)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [loadIssue, setLoadIssue] = useState('')
  const [reload, setReload] = useState(0)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const savingReview = useRef(false)

  useEffect(() => {
    let active = true
    api(`${path}/mine`, { method: 'POST', token })
      .then(review => {
        if (!active) return
        setInitial(review ?? null)
        setRating(review?.rating || 0)
        setComment(review?.comment || '')
        setLoadIssue('')
      })
      .catch(error => { if (active) setLoadIssue(error.message) })
    return () => { active = false }
  }, [path, token, reload])

  async function save(event) {
    event.preventDefault()
    if (!rating || savingReview.current) return
    savingReview.current = true
    setSaving(true)
    setMessage('')
    setError('')
    try {
      const review = await api(`${path}/mine`, { method: 'PUT', token, body: { rating, comment } })
      setInitial(review)
      setComment(review.comment)
      setMessage('Review saved.')
      onSaved()
    } catch (error) {
      setError(error.message)
    } finally {
      savingReview.current = false
      setSaving(false)
    }
  }

  if (loadIssue) {
    return (
      <div className="review-access">
        <p role="alert">{loadIssue}</p>
        <button className="secondary-btn" type="button" onClick={() => {
          setLoadIssue('')
          setReload(value => value + 1)
        }}>Try again</button>
      </div>
    )
  }
  if (initial === undefined) return <p role="status">Loading your review…</p>

  return (
    <form className="review-editor" onSubmit={save}>
      <fieldset className="review-ratings" disabled={saving}>
        <legend>{initial ? 'Edit your rating' : 'Rate this product'}</legend>
        <div className="review-choices">
          {ratings.map(value => (
            <label className="review-choice" key={value}>
              <input type="radio" name="review-rating" value={value} checked={rating === value}
                aria-label={`${value} ${value === 1 ? 'star' : 'stars'}`} onChange={() => setRating(value)} />
              <Star size={25} fill={value <= rating ? 'currentColor' : 'none'} aria-hidden="true" />
            </label>
          ))}
        </div>
      </fieldset>
      <label className="review-comment">
        Comment (optional)
        <textarea rows={3} maxLength={500} disabled={saving} value={comment}
          onChange={event => setComment(event.target.value)} />
      </label>
      <div className="review-editor-actions">
        <button type="submit" className="primary-btn" disabled={saving || rating === 0}>
          {saving ? 'Saving…' : 'Save review'}
        </button>
        {message && <p className="review-saved" role="status">{message}</p>}
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  )
}

export default function ProductReviews({ product, summary, token, role, onClose, onSignIn, onReviewSaved }) {
  const dialog = useRef(null)
  const [page, setPage] = useState({ reviews: [], previousOffset: null, nextOffset: null })
  const [offset, setOffset] = useState(0)
  const [refresh, setRefresh] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const path = `/products/${encodeURIComponent(product.id)}/reviews`

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    api(`${path}?offset=${offset}`)
      .then(result => {
        if (!Array.isArray(result?.reviews)) throw new Error('Product reviews are temporarily unavailable.')
        if (!active) return
        setPage(result)
      })
      .catch(error => { if (active) setError(error.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [path, offset, refresh])

  function reviewSaved() {
    setOffset(0)
    setRefresh(value => value + 1)
    onReviewSaved()
  }

  return (
    <dialog ref={dialog} className="modal review-dialog" aria-labelledby="product-review-title"
      onCancel={event => { event.preventDefault(); onClose() }}>
      <button type="button" className="icon-button modal-close" aria-label="Close reviews" onClick={onClose}>
        <X size={20} aria-hidden="true" />
      </button>
      <h2 className="modal-title" id="product-review-title">{product.name}</h2>
      <p className="review-summary"><Star size={16} aria-hidden="true" /> {summaryText(summary)}</p>
      {token && role === 'customer' && (
        <ReviewEditor key={token} path={path} token={token} onSaved={reviewSaved} />
      )}
      {!token && (
        <button className="secondary-btn" type="button" onClick={onSignIn}>Sign in to leave a review</button>
      )}
      <section className="review-list" aria-labelledby="customer-reviews-heading" aria-busy={loading}>
        <h3 id="customer-reviews-heading">Customer reviews</h3>
        {loading && <p role="status">Loading reviews…</p>}
        {error && (
          <div className="review-access">
            <p role="alert">{error}</p>
            <button className="secondary-btn" type="button" onClick={() => setRefresh(value => value + 1)}>
              Refresh reviews
            </button>
          </div>
        )}
        {!loading && !error && (
          <>
            {page.reviews.length === 0 && <p>No reviews yet.</p>}
            <ul className="review-records">
              {page.reviews.map(review => (
                <li key={review.id}>
                  <div className="review-record-meta">
                    <span><Star size={14} aria-hidden="true" /> {review.rating} / 5</span>
                    <time dateTime={review.created_at}>{reviewDate.format(new Date(review.created_at))}</time>
                  </div>
                  {review.comment && <p>{review.comment}</p>}
                </li>
              ))}
            </ul>
          </>
        )}
        {(offset > 0 || page.nextOffset !== null) && (
          <div className="review-pagination">
            <button type="button" className="secondary-btn" disabled={loading || page.previousOffset === null}
              onClick={() => setOffset(page.previousOffset)}>Previous</button>
            <button type="button" className="secondary-btn" disabled={loading || !!error || page.nextOffset === null}
              onClick={() => setOffset(page.nextOffset)}>Next</button>
          </div>
        )}
      </section>
    </dialog>
  )
}
