
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen, ShoppingBag, Search, UserRound, Sparkles, X, Plus, Minus,
  Menu, ArrowUpRight, Heart, LogOut, Package, LayoutDashboard,
  Check, CalendarDays, MessageCircle, Send, LoaderCircle,
  BookMarked, GraduationCap, Bookmark, LibraryBig, ShieldCheck, Filter,
} from 'lucide-react'
import {
  BrowserRouter, Link, NavLink, Navigate, Route, Routes, matchPath,
  useInRouterContext, useLocation, useNavigate,
} from 'react-router-dom'
import { api, peso, sampleProducts } from './api'
import { AuthProvider } from './context/AuthContext.jsx'
import { CartProvider } from './context/CartContext.jsx'
import { useAuth } from './hooks/useAuth'
import { useCart } from './hooks/useCart'
import { useOnlineStatus } from './hooks/useOnlineStatus'
import { OrderDetails, ProductDetails } from './pages/RouteDetails.jsx'
import AdminProducts from './AdminProducts.jsx'
import StudyBuddy, { StudyReminderPopup } from './StudyBuddy.jsx'
import PaymentResult, { paymentResultPaths } from './PaymentResult.jsx'
import { AdminPickupOrder, CustomerOrders } from './PickupOrders.jsx'
import ProductReviews, { ProductReviewLink } from './ProductReviews.jsx'
import { FavoriteButton, useFavorites } from './Favorites.jsx'
import BuyNow, { PickupSlotOptions } from './BuyNow.jsx'
import VoucherPicker from './VoucherPicker.jsx'
import './welcome-3d.css'

const themes = [
  ['#d2b6e2','#3b1f65','#ffecba'], ['#f5b2a6','#702e43','#ffe7cd'],
  ['#c5dcd7','#275c56','#f0ffd9'], ['#e7d0ab','#72572d','#fff6d8'],
  ['#bbb8ed','#2b2d78','#fff1a2'], ['#cfdba8','#4b6530','#fffdcd'],
  ['#f1c9a9','#944c26','#fff0d2'], ['#c9d9f1','#29477c','#ffe8b8'],
]

function ProductCover({ product, index = 0 }) {
  const [bg, ink, pale] = themes[index % themes.length]
  const words = product.name.split(' ')
  const title = words.length > 3 ? <>{words.slice(0,2).join(' ')}<br/>{words.slice(2).join(' ')}</> : product.name
  return <div className="cover" style={{'--cover-bg': bg,'--cover-ink': ink,'--cover-pale': pale}}>
    <div className="cover-topline">CAMPUS<br/>EDITIONS <span>✳</span></div>
    <div className="cover-orbit"><span className="cover-moon"/><span className="cover-small-orbit"/></div>
    <div className="cover-title">{title}</div>
    <div className="cover-bottom">LEARN SOMETHING NEW <span>NO. {String(index+1).padStart(2,'0')}</span></div>
  </div>
}

function HeroBooks() {
  const [move, setMove] = useState({x: 0, y: 0})
  return <div className="hero-art" onMouseMove={event => {
    const bounds = event.currentTarget.getBoundingClientRect()
    setMove({x: ((event.clientX-bounds.left)/bounds.width-.5)*16, y: ((event.clientY-bounds.top)/bounds.height-.5)*12})
  }} onMouseLeave={() => setMove({x:0,y:0})}>
    <div className="orbit orbit-a"/><div className="orbit orbit-b"/>
    <div className="art-float float-sun">✳</div>
    <div className="art-float float-star">✦</div>
    <div className="art-float float-dot">✷</div>
    <div className="hero-pill pill-top"><GraduationCap size={17}/> Made for campus life</div>
    <div className="book-scene" style={{'--mx':`${move.x}px`,'--my':`${move.y}px`}}>
      <div className="book-ground"/>
      <div className="book3d book-bottom"><div className="book-front">YOUR<br/>NEXT<br/>CHAPTER <span>✦</span></div><div className="book-spine">CAMPUS SHELF</div><div className="book-pages"/></div>
      <div className="book3d book-middle"><div className="book-front">GOOD<br/>THINGS<br/>TAKE<br/>PAGES <span>✳</span></div><div className="book-spine">READ MORE</div><div className="book-pages"/></div>
      <div className="book3d book-top"><div className="book-front">STUDY<br/>IN<br/><em>STYLE</em><span>✺</span></div><div className="book-spine">CAMPUS EDITION</div><div className="book-pages"/></div>
      <div className="book-sparkle s1">✦</div><div className="book-sparkle s2">✧</div>
    </div>
    <div className="hero-pill pill-bottom"><BookOpen size={16}/> Stories worth staying up for</div>
    <div className="hero-3d-tag">IN A<br/>WORLD OF<br/><b>WORDS.</b></div>
  </div>
}

function Modal({ children, onClose, wide = false }) {
  return <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()} role="presentation">
    <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true">
      <button className="icon-button modal-close" onClick={onClose} aria-label="Close dialog"><X size={20}/></button>
      {children}
    </div>
  </div>
}

function AuthModal({ onClose, onAuthenticated, mode: routeMode, onModeChange }) {
  const [localMode, setLocalMode] = useState('login')
  const mode = routeMode || localMode
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [studentId, setStudentId] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true)
    try {
      if (mode === 'register') await api('/auth/register', {method:'POST',body:{email,password,fullName,studentId:studentId||null}})
      const result = await api('/auth/login', {method:'POST',body:{email,password}})
      onAuthenticated(result)
    } catch(err) { setError(err.message) }
    finally { setBusy(false) }
  }
  return <Modal onClose={onClose}>
    <div className="modal-icon"><BookOpen size={25}/></div>
    <p className="eyebrow">WELCOME TO YOUR BOOKISH ERA</p>
    <h2 className="modal-title">{mode === 'login' ? 'Hello, book lover.' : 'Join the shelf.'}</h2>
    <p className="modal-sub">{mode === 'login' ? 'Sign in to save your finds and check out with Maya.' : 'Create your campus bookstore account in a few little steps.'}</p>
    <form className="auth-form" onSubmit={submit}>
      {mode === 'register' && <><label>Full name<input required minLength={2} value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Your full name"/></label><label>Student ID <span>(optional)</span><input value={studentId} onChange={e=>setStudentId(e.target.value)} placeholder="e.g. STU001"/></label></>}
      <label>Email address<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@school.edu"/></label>
      <label>Password<input required type="password" autoComplete={mode==='login'?'current-password':'new-password'} minLength={mode==='register'?8:1} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your password"/></label>
      {error && <div className="form-error" role="alert">{error}</div>}
      <button className="primary-btn full" disabled={busy}>{busy ? 'One moment...' : mode==='login' ? 'Sign in' : 'Create my account'}</button>
    </form>
    <div className="modal-switch">{mode==='login'?'New around here?':'Already have an account?'} <button onClick={() => {
      const next = mode === 'login' ? 'register' : 'login'
      if (onModeChange) onModeChange(next)
      else setLocalMode(next)
      setError('')
    }}>{mode==='login'?'Create an account':'Sign in'}</button></div>
  </Modal>
}

function ProductCard({ product, index, onAdd, disabled, canOrder = true, reviewSummary, onReview, favorite, onBuyNow, detailLink = true }) {
  return <article className="product-card">
    <div className="product-visual"><div className="cover-shadow"><ProductCover product={product} index={index}/></div>
      <span className="card-chip">{product.course_codes?.[0] || 'CAMPUS'}</span>
      {favorite && <FavoriteButton product={product} {...favorite} />}
      {canOrder&&<button className="round-add" onClick={() => onAdd(product)} title={disabled?'Sign in to add to cart':'Add to bag'} aria-label={`Add ${product.name} to bag`}><Plus size={21}/></button>}
    </div>
    <p className="product-category">{product.categories?.name || 'Campus collection'}</p>
    <h3>{detailLink ? <Link to={`/products/${encodeURIComponent(product.id)}`}>{product.name}</Link> : product.name}</h3>
    <div className="product-meta"><strong>{peso(product.price)}</strong><span>{product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</span></div>
    {!disabled && (
      <div className="product-card-actions">
        <ProductReviewLink product={product} summary={reviewSummary} onOpen={onReview} />
        {onBuyNow && Number(product.stock) > 0 && (
          <button className="secondary-btn buy-now-trigger" type="button"
            aria-label={`Buy ${product.name} now`} onClick={() => onBuyNow(product)}>Buy Now</button>
        )}
      </div>
    )}
  </article>
}

const journal = [
  {label:'STUDY LIFE',title:'Small study rituals that make big days feel lighter',copy:'A calmer desk, a good book, and a plan that actually fits your life.',theme:'journal-lilac',icon:'✳',read:'4 MIN READ'},
  {label:'BOOKISH CORNER',title:'Why we still love turning real pages',copy:'A little love letter to the margins, notes, and stories we keep.',theme:'journal-peach',icon:'✦',read:'3 MIN READ'},
  {label:'CAMPUS NOTES',title:'Your semester starter pack, thoughtfully picked',copy:'Make room in your bag for the things that help you grow.',theme:'journal-mint',icon:'✿',read:'5 MIN READ'},
]

function Welcome3D({ onEnter }) {
  return <div className="welcome3d-backdrop" role="dialog" aria-modal="true" aria-labelledby="welcome3d-title">
    <section className="welcome3d-panel">
      <div className="welcome3d-light welcome3d-light-one" />
      <div className="welcome3d-light welcome3d-light-two" />
      <div className="welcome3d-copy">
        <p className="welcome3d-eyebrow"><BookOpen size={18}/> A NEW CHAPTER BEGINS</p>
        <h1 id="welcome3d-title">Welcome to<br/><em>CampusShelf!</em></h1>
        <p className="welcome3d-description">Your little corner of campus for good books and big ideas. Every great chapter starts here.</p>
        <button className="welcome3d-enter" onClick={onEnter}>Get Started <ArrowUpRight size={19}/></button>
        <p className="welcome3d-note">✳ CAMPUSSHELF · YOUR BOOKISH ERA</p>
      </div>
      <div className="welcome3d-stage" aria-hidden="true">
        <div className="welcome3d-ring welcome3d-ring-one" />
        <div className="welcome3d-ring welcome3d-ring-two" />
        <div className="welcome3d-spark welcome3d-spark-one">✦</div>
        <div className="welcome3d-spark welcome3d-spark-two">✳</div>
        <div className="welcome3d-spark welcome3d-spark-three">✧</div>
        <div className="welcome3d-book welcome3d-book-back"><span className="welcome3d-spine">CAMPUS EDITION</span><span className="welcome3d-cover">A LITTLE<br/>MORE<br/>WONDER <b>✳</b></span></div>
        <div className="welcome3d-book welcome3d-book-middle"><span className="welcome3d-spine">READ & GROW</span><span className="welcome3d-cover">STORIES<br/>FOR<br/>DREAMERS <b>✦</b></span></div>
        <div className="welcome3d-book welcome3d-book-front"><span className="welcome3d-spine">CAMPUSSHELF</span><span className="welcome3d-cover">YOUR<br/><i>NEXT</i><br/>CHAPTER <b>✺</b></span></div>
        <div className="welcome3d-shadow" />
      </div>
    </section>
  </div>
}

function App() {
  const [products,setProducts] = useState(sampleProducts)
  const [preview,setPreview] = useState(true)
  const [reviewProduct, setReviewProduct] = useState(null)
  const [reviewSummaries, setReviewSummaries] = useState(() => new Map())
  const [reviewRefresh, setReviewRefresh] = useState(0)
  const reviewIds = useMemo(() => preview ? '' : products.slice(0, 50).map(product => product.id).join(','), [products, preview])
  const [search,setSearch] = useState('')
  const [category,setCategory] = useState('All books')
  const location = useLocation()
  const go = useNavigate()
  const path = location.pathname.replace(/\/+$/, '').toLowerCase() || '/'
  const checkoutPage = path === '/checkout'
  const cartPage = path === '/cart' || checkoutPage
  const adminPage = Boolean(matchPath('/admin/*', path))
  const isPaymentResultPage = paymentResultPaths.some(route => matchPath(route, path))
  const authPage = path === '/login' || path === '/register'
  const [menuOpen,setMenuOpen] = useState(false)
  const [authOpen,setAuthOpen] = useState(false)
  const [welcomeOpen,setWelcomeOpen] = useState(path === '/')
  const [buyNowProduct, setBuyNowProduct] = useState(null)
  const [stats,setStats] = useState(null)
  const [adminOrders,setAdminOrders] = useState([])
  const [pickupSlots,setPickupSlots] = useState([])
  const [pickupId,setPickupId] = useState('')
  const [coupon,setCoupon] = useState('')
  const [busy,setBusy] = useState(false)
  const [toast,setToast] = useState('')
  const [aiMessage,setAiMessage] = useState('')
  const [aiResponse,setAiResponse] = useState(null)
  const [aiBusy,setAiBusy] = useState(false)
  const { token, user, saveSession, clearSession } = useAuth()
  const { cart, isSaving: cartSaving, refreshCart, changeQuantity, clearCart } = useCart()
  const isOnline = useOnlineStatus()
  const favoriteToken = user?.role === 'customer' ? token : ''
  const favorites = useFavorites(favoriteToken)
  const favoriteIds = useMemo(() => new Set(favorites.products.map(product => product.id)), [favorites.products])
  const adminLoadId = useRef(0)

  const showToast = useCallback(message => {setToast(message)},[])
  useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(''),3600);return()=>clearTimeout(timer)},[toast])
  useEffect(()=>{
    const controller = new AbortController()
    api('/products?limit=50', { signal: controller.signal })
      .then(data => {
        if (!controller.signal.aborted && Array.isArray(data)) {
          setProducts(data)
          setPreview(false)
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setPreview(true)
      })
    return () => controller.abort()
  },[])

  useEffect(() => {
    if (!reviewIds) return
    let active = true
    api(`/products/review-summaries?ids=${encodeURIComponent(reviewIds)}`)
      .then(data => {
        if (active && Array.isArray(data)) setReviewSummaries(new Map(data.map(item => [item.product_id, item])))
      })
      .catch(() => {})
    return () => { active = false }
  }, [reviewIds, reviewRefresh])

  function authenticated(result){
    saveSession(result)
    setAuthOpen(false)
    if (isPaymentResultPage) return

    if (result.user?.role === 'admin') {
      setReviewProduct(null)
      setBuyNowProduct(null)
    }

    const from = authPage ? location.state?.from : null
    const adminDestination = from && matchPath('/admin/*', from.pathname)
    if (result.user?.role === 'admin' && !adminDestination) {
      navigate('/admin', { replace: authPage })
    } else if (from) {
      navigate(from, { replace: true, state: from.state })
    } else if (authPage) {
      navigate('/', { replace: true })
    }
  }
  function logout(){
    if(!window.confirm('Are you sure you want to logout?'))return
    adminLoadId.current += 1
    clearSession()
    navigate('/', { replace: true })
    setWelcomeOpen(false)
    setReviewProduct(null)
    setBuyNowProduct(null)
    showToast('You have successfully logged out!')
  }
  function navigate(destination, options) {
    setMenuOpen(false)
    go(destination, options)
  }

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [path])

  useEffect(() => {
    if (adminPage && token && user?.role === 'admin') loadAdmin()
  }, [adminPage, token, user?.role])

  useEffect(() => {
    if (!cartPage || !token || user?.role !== 'customer') return
    const controller = new AbortController()
    refreshCart()
    api('/pickup/slots', { signal: controller.signal })
      .then(slots => {
        if (!controller.signal.aborted) setPickupSlots(slots)
      })
      .catch(() => {
        if (!controller.signal.aborted) setPickupSlots([])
      })
    return () => controller.abort()
  }, [cartPage, token, user?.role, refreshCart])

  function enterWelcome() {
    setWelcomeOpen(false)
  }

  function goShop() {
    navigate('/products')
  }

  function openStudyCompanion() {
    navigate('/ai-assistant', { state: { returnTo: location } })
  }

  function closeRouteDialog() {
    const returnTo = location.state?.returnTo
    navigate(returnTo || '/products', { replace: true, state: returnTo?.state })
  }

  function requireSession(content, role) {
    if (!user || !token) {
      return <Navigate to="/login" state={{ from: location }} replace />
    }
    if (role && user.role !== role) {
      return <main className="inner-page section-width">
        <div className="empty-state">
          <ShieldCheck size={40} aria-hidden="true" />
          <h1>Access restricted</h1>
          <Link to="/">Back to CampusShelf</Link>
        </div>
      </main>
    }
    return content
  }

  async function toggleFavorite(product) {
    if (!favoriteToken) {
      setAuthOpen(true)
      return
    }
    try {
      const saved = await favorites.toggle(product.id, favoriteIds.has(product.id))
      if (saved !== null) showToast(saved ? 'Added to My Favorites.' : 'Removed from My Favorites.')
    } catch (error) {
      showToast(error.message)
    }
  }

  function favoriteProps(product) {
    return {
      saved: favoriteIds.has(product.id),
      disabled: favorites.loading || favorites.pending.includes(product.id),
      onToggle: toggleFavorite,
    }
  }

  async function addToCart(product){
    if(user?.role==='admin'){showToast('Admin accounts manage the bookstore and cannot place orders.');return}
    if(product.id.startsWith('preview-')){showToast('Preview mode: start the backend to shop with live products.');return}
    if(!token){setAuthOpen(true);return}
    if(product.stock<=0){showToast('Sorry, this item is sold out.');return}
    try {
      if (await changeQuantity(product.id, 1, product)) showToast('Added to your book bag!')
    } catch (error) {
      showToast(error.message)
    }
  }

  async function updateCart(productId, delta) {
    try {
      await changeQuantity(productId, delta)
    } catch (error) {
      showToast(error.message)
    }
  }

  async function clearBookBag() {
    try {
      if (await clearCart()) showToast('Your bag is cleared.')
    } catch (error) {
      showToast(error.message)
    }
  }
  function openCart() {
    if (!cartPage) navigate('/cart', { state: { returnTo: location } })
  }
  function closeAuth() {
    setAuthOpen(false)
    setBuyNowProduct(null)
    if (authPage) closeRouteDialog()
  }

  function openBuyNow(product) {
    setBuyNowProduct(product)
    if (!token) setAuthOpen(true)
  }

  async function payForOrder(order) {
    const orderId = order?.order_id || order?.id
    if (!orderId) {
      showToast('Check My Orders for your checkout status.')
      navigate('/orders', { replace: true })
      return
    }
    try {
      const payment = await api(`/payments/maya/checkout/${encodeURIComponent(orderId)}`, { method: 'POST', token })
      if (!payment?.redirectUrl) throw new Error('Maya did not return a checkout link.')
      window.location.assign(payment.redirectUrl)
    } catch (error) {
      showToast(`Order ${orderId.slice(0, 8)} created. Maya: ${error.message}`)
      navigate('/orders', { replace: true })
    }
  }

  async function checkoutBuyNow(body) {
    const order = await api('/orders/buy-now', { method: 'POST', token, body })
    await payForOrder(order)
    setBuyNowProduct(null)
  }

  async function checkout(){
    if(user?.role==='admin'){showToast('Only customer accounts can check out.');return}
    if(!token){setAuthOpen(true);return}
    if (!isOnline || busy || cartSaving || !cart.items.length) return
    setBusy(true)
    if (!checkoutPage) navigate('/checkout', { replace: true, state: location.state })
    try{
      const order=await api('/orders/checkout',{method:'POST',token,body:{
        items:cart.items.map(item=>({productId:item.product_id,quantity:item.quantity})),
        ...(coupon.trim()?{couponCode:coupon.trim()}:{}),
        ...(pickupId?{pickupSlotId:pickupId}:{}),
        idempotencyKey:crypto.randomUUID(),
      }})
      await refreshCart({ fresh: true })
      await payForOrder(order)
    }catch(err){showToast(err.message)}finally{setBusy(false)}
  }
  async function loadAdmin() {
    const loadId = ++adminLoadId.current
    try {
      const [counts, allOrders] = await Promise.all([
        api('/admin/dashboard', { token }),
        api('/admin/orders', { token }),
      ])
      if (loadId === adminLoadId.current) {
        setStats(counts)
        setAdminOrders(allOrders || [])
      }
    } catch (error) {
      if (loadId === adminLoadId.current) showToast(error.message)
    }
  }
  async function refreshAdminProducts(){
    try{
      const updatedProducts=await api('/products?limit=50')
      if(Array.isArray(updatedProducts)){setProducts(updatedProducts);setPreview(false)}
      await loadAdmin()
    }catch(err){showToast(err.message)}
  }
  async function setOrderStatus(id, status) {
    try {
      const result = await api(`/admin/orders/${encodeURIComponent(id)}/status`, {
        method: 'PATCH', token, body: { status },
      })
      const nextStatus = result?.new_status || status
      adminLoadId.current += 1
      setAdminOrders(current => current.map(order => order.id === id ? { ...order, status: nextStatus } : order))
      showToast(nextStatus === 'ready' ? 'Order marked ready for pickup.' : 'Order status updated.')
    } catch (error) {
      await loadAdmin()
      showToast(error.message)
    }
  }
  async function sendAI(event){
    event.preventDefault();if(!aiMessage.trim())return
    if(!token){setAuthOpen(true);return}
    setAiBusy(true);setAiResponse(null)
    try{const data=await api('/ai/assistant',{method:'POST',token,body:{message:aiMessage.trim()}});setAiResponse(data)}catch(err){showToast(err.message)}finally{setAiBusy(false)}
  }

  const categories=['All books','Programming','Textbooks','Networking','School Supplies','Campus Merchandise']
  const visibleProducts=useMemo(()=>products.filter(p=>{
    const text=`${p.name} ${p.description||''} ${(p.course_codes||[]).join(' ')}`.toLowerCase()
    return text.includes(search.trim().toLowerCase()) && (category==='All books'||p.categories?.name===category)
  }),[products,search,category])
  const itemCount=cart.items?.reduce((sum,item)=>sum+item.quantity,0)||0
  const subtotal=cart.items?.reduce((sum,item)=>sum+item.quantity*Number(item.products?.price||0),0)||0
  const voucherCartItems = (cart.items || []).map(item => ({ productId: item.product_id, quantity: item.quantity }))

  if (isPaymentResultPage) {
    const resultPage = <PaymentResult
      token={token}
      onSignIn={() => setAuthOpen(true)}
      onOrders={() => navigate(user?.role === 'admin' ? '/admin' : '/orders', { replace: true })}
      onHome={() => navigate('/', { replace: true })}
    />

    return <>
      <Routes>
        {paymentResultPaths.map(route => <Route key={route} path={route} element={resultPage} />)}
      </Routes>
      {authOpen && <AuthModal onClose={closeAuth} onAuthenticated={authenticated} />}
    </>
  }

  const catalog = (
    <section className="store-section section-width" id="shop">
        <div className="section-heading"><div><p className="eyebrow"><span className="little-star">✳</span> THE GOOD STUFF</p><h2>Find your <em>next favorite.</em></h2><p>Curated essentials for curious minds and busy backpacks.</p></div><span className="section-stamp">FRESH PICKS <span>✳</span> JUST FOR YOU</span></div>
        <div className="catalog-toolbar"><div className="category-chips">{categories.map(name=><button key={name} className={category===name?'selected':''} onClick={()=>setCategory(name)}>{name}</button>)}</div><label className="catalog-search"><Search size={17}/><input aria-label="Search products" placeholder="Search collection" value={search} onChange={e=>setSearch(e.target.value)}/></label></div>
        {preview&&<div className="preview-notice"><span>✳ Preview catalog</span> Connect your Express backend at <code>localhost:5000</code> to shop real Supabase products and use Maya Checkout.</div>}
        {visibleProducts.length ? (
          <div className="product-grid">
            {(path === '/' ? visibleProducts.slice(0, 12) : visibleProducts).map(product => (
              <ProductCard key={product.id} product={product} index={products.indexOf(product)}
                onAdd={addToCart} disabled={preview} canOrder={user?.role !== 'admin'}
                reviewSummary={reviewSummaries.get(product.id)} onReview={setReviewProduct}
                favorite={!preview && user?.role !== 'admin' ? favoriteProps(product) : undefined}
                onBuyNow={!preview && user?.role !== 'admin' ? openBuyNow : undefined} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <Search size={32} />
            <h3>No books found, yet.</h3>
            <p>Try another search or browse a different category.</p>
            <button className="secondary-btn" onClick={() => { setSearch(''); setCategory('All books') }}>Clear filters</button>
          </div>
        )}
    </section>
  )

  const home = (
    <main>
      <section className="hero"><div className="hero-inner">
        <div className="hero-copy">
          <div className="hero-eyebrow"><span className="mini-spark">✳</span> THE BOOKSTORE FOR BIG DREAMERS</div>
          <h1>Good books.<br/><em>Big ideas.</em><br/>Your chapter.</h1>
          <p className="hero-description">From first-day notebooks to last-minute study guides. Everything your curious mind needs, in one happy little corner of campus.</p>
          <div className="hero-search"><Search size={20}/><input placeholder="Search titles, topics, or course codes..." value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==='Enter'&&goShop()}/><button onClick={goShop}>Find my next read</button></div>
          <div className="hero-footnote"><span className="avatar-stack"><i>📖</i><i>✏️</i><i>💜</i></span> A little more joy in every study session</div>
        </div>
        <HeroBooks/>
      </div></section>

      <section className="ribbon" aria-label="Store highlights"><div className="ribbon-inner"><span>STUDY SMARTER <b>✳</b></span><span>DISCOVER MORE <b>✦</b></span><span>YOUR CAMPUS FAVORITES <b>✳</b></span><span>READ HAPPY <b>✦</b></span></div></section>

      {catalog}

      <section className="feature-band"><div className="section-width feature-band-inner"><div className="feature-orbit">✳<span>✦</span></div><div><p className="eyebrow">YOUR NEW FAVORITE STUDY PAL</p><h2>Stuck on what<br/>to read <em>next?</em></h2><p>Meet our AI study buddy. Tell it your course, your budget, or that topic you just can't figure out. It'll help you find something from our real bookstore shelves.</p><button className="dark-btn" onClick={openStudyCompanion}><Sparkles size={17}/> Ask the study buddy</button></div><div className="feature-card-3d"><div className="feature-bubble bubble-one">Any books for IT03?</div><div className="feature-bubble bubble-two">Let's find your perfect match ✨</div><div className="feature-mini-book">AI<br/>STUDY<br/>BUDDY <span>✳</span></div><div className="feature-chip">POWERED BY GEMINI</div></div></div></section>

      <section className="journal-section section-width"><div className="section-heading"><div><p className="eyebrow"><span className="little-star">✳</span> BETWEEN THE PAGES</p><h2>A little <em>campus inspiration.</em></h2><p>Thoughts, study rituals, and tiny reminders to keep going.</p></div></div><div className="journal-grid">{journal.map(entry=><article className="journal-card" key={entry.title}><div className={`journal-art ${entry.theme}`}><span>{entry.icon}</span><div className="journal-art-label">STORIES<br/>FOR<br/>STUDENTS.</div></div><div className="journal-info"><span>{entry.label} · {entry.read}</span><h3>{entry.title}</h3><p>{entry.copy}</p></div></article>)}</div></section>

      <section className="newsletter"><div className="newsletter-inner"><span className="newsletter-spark">✦</span><div><p className="eyebrow">ONE CHAPTER AT A TIME</p><h2>Make room for<br/><em>more wonder.</em></h2><p>You've got this semester. We've got your books.</p></div><button onClick={goShop} className="primary-btn">Explore the shelves</button><span className="newsletter-spark other">✳</span></div></section>
    </main>
  )

  const favoritePage = (
    <main className="inner-page section-width favorites-page">
      <div className="inner-title"><h1>My <em>Favorites</em></h1></div>
      {!favoriteToken ? (
        <div className="empty-state">
          <Heart size={36} aria-hidden="true" />
          <h3>Sign in to see your saved books</h3>
          <button className="primary-btn" type="button" onClick={() => setAuthOpen(true)}>Sign in</button>
        </div>
      ) : (
        <>
          {favorites.loading && <p className="favorites-message" role="status">Loading favorites…</p>}
          {favorites.error && (
            <div className="favorites-message">
              <p role="alert">{favorites.error}</p>
              <button className="secondary-btn" type="button" onClick={favorites.refresh}>Try again</button>
            </div>
          )}
          {favorites.products.length > 0 && (
            <div className="product-grid">
              {favorites.products.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} onAdd={addToCart}
                  canOrder={Number(product.stock) > 0} reviewSummary={reviewSummaries.get(product.id)}
                  onReview={setReviewProduct} favorite={favoriteProps(product)} onBuyNow={openBuyNow} />
              ))}
            </div>
          )}
          {!favorites.loading && !favorites.error && favorites.products.length === 0 && (
            <div className="empty-state">
              <Heart size={36} aria-hidden="true" />
              <h3>No saved books yet</h3>
              <p>Tap the heart on a book card to save it here.</p>
              <button className="secondary-btn" type="button" onClick={goShop}>Explore books</button>
            </div>
          )}
        </>
      )}
    </main>
  )

  const ordersPage = (
    <main className="inner-page section-width">
      <div className="inner-title">
        <p className="eyebrow">YOUR CAMPUS JOURNEY</p>
        <h1>Your <em>orders.</em></h1>
        <p>Little milestones, one book at a time.</p>
      </div>
      <CustomerOrders key={user?.id || token} token={token} onBrowse={goShop} />
    </main>
  )

  const adminView = (
    <main className="inner-page section-width">
      <div className="inner-title">
        <p className="eyebrow">BACKSTAGE AT THE BOOKSTORE</p>
        <h1>Store <em>overview.</em></h1>
        <p>Small details, big difference.</p>
      </div>
          <div className="admin-stats">
            {[
              ['Products', stats?.products, BookMarked],
              ['Orders', stats?.orders, ShoppingBag],
              ['Customers', stats?.users, UserRound],
              ['Coupons', stats?.coupons, Bookmark],
            ].map(([label, value, Icon]) => (
              <div className="admin-stat" key={label}>
                <Icon size={24} />
                <span>{label}</span>
                <strong>{value ?? '—'}</strong>
              </div>
            ))}
          </div>
          <AdminProducts token={token} onChanged={refreshAdminProducts} />
          <h2 className="admin-subhead">Recent orders</h2>
          <div className="orders-list">
            {adminOrders.map(order => (
              <AdminPickupOrder key={order.id} order={order} onStatusChange={setOrderStatus} />
            ))}
          </div>
    </main>
  )

  const renderProductDetails = product => (
    <ProductCard
      product={product} index={Math.max(0, products.findIndex(item => item.id === product.id))}
      onAdd={addToCart} disabled={product.id.startsWith('preview-')}
      canOrder={user?.role !== 'admin'}
      reviewSummary={reviewSummaries.get(product.id)} onReview={setReviewProduct}
      favorite={!product.id.startsWith('preview-') && user?.role !== 'admin' ? favoriteProps(product) : undefined}
      onBuyNow={user?.role !== 'admin' ? openBuyNow : undefined}
      detailLink={false}
    />
  )

  const cartTitle = checkoutPage ? 'Checkout' : 'Your book bag'
  const cartActionsDisabled = busy || cartSaving || !isOnline
  const cartView = (
    <div className="drawer-overlay"
      onMouseDown={event => event.target === event.currentTarget && closeRouteDialog()}>
      <aside className="cart-drawer" role="dialog" aria-modal="true" aria-label={cartTitle}>
        <div className="drawer-top">
          <div>
            <p className="eyebrow">YOUR HAPPY LITTLE HAUL</p>
            <h2>{cartTitle} <span>({itemCount})</span></h2>
          </div>
          <button className="icon-button" onClick={closeRouteDialog} aria-label="Close cart">
            <X size={22} />
          </button>
        </div>
        {!user ? (
          <div className="empty-state">
            <ShoppingBag size={38} />
            <h3>Ready to fill your bag?</h3>
            <p>Sign in to save your picks and check out.</p>
            <Link className="primary-btn" to="/login" state={{ from: location, returnTo: location }}>
              Sign in
            </Link>
          </div>
        ) : (
          <>
            <div className="drawer-items">
              {cart.items?.length ? cart.items.map((item, index) => (
                <div className="cart-line" key={item.id}>
                  <div className="cart-cover">
                    <ProductCover product={item.products || { name: 'Book' }} index={index} />
                  </div>
                  <div className="cart-details">
                    <h3>{item.products?.name}</h3>
                    <span>{peso(item.products?.price)}</span>
                    <div className="quantity">
                      <button disabled={cartActionsDisabled} onClick={() => updateCart(item.product_id, -1)}
                        aria-label="Decrease quantity"><Minus size={14} /></button>
                      <b>{item.quantity}</b>
                      <button disabled={cartActionsDisabled} onClick={() => updateCart(item.product_id, 1)}
                        aria-label="Increase quantity"><Plus size={14} /></button>
                    </div>
                  </div>
                  <strong>{peso((item.products?.price || 0) * item.quantity)}</strong>
                </div>
              )) : (
                <div className="empty-state">
                  <ShoppingBag size={38} />
                  <h3>Your bag is a blank page.</h3>
                  <p>Let's fill it with something wonderful.</p>
                  <button className="secondary-btn" onClick={goShop}>Browse books</button>
                </div>
              )}
            </div>
            {cart.items?.length > 0 && (
              <div className="drawer-bottom">
                {!isOnline && <p className="checkout-note" role="status">Reconnect to update your bag or check out.</p>}
                <label className="field-label">
                  Pickup schedule (optional)
                  <select value={pickupId} disabled={cartActionsDisabled} onChange={event => setPickupId(event.target.value)}>
                    <option value="">Choose a schedule at checkout</option>
                    <PickupSlotOptions slots={pickupSlots} />
                  </select>
                </label>
                <VoucherPicker token={token} items={voucherCartItems} subtotal={subtotal} code={coupon}
                  onCodeChange={setCoupon} disabled={cartActionsDisabled} />
                <p className="checkout-note">Final total, coupons, stock and student discounts are verified by the backend.</p>
                <button className="primary-btn full" disabled={cartActionsDisabled} onClick={checkout}>
                  {busy ? 'Preparing your checkout...' : 'Continue to Maya Checkout'}
                </button>
                <button className="clear-link" disabled={cartActionsDisabled} onClick={clearBookBag}>Clear bag</button>
              </div>
            )}
          </>
        )}
      </aside>
    </div>
  )

  const adminAssistant = (
    <div className="drawer-overlay" onMouseDown={event=>event.target===event.currentTarget&&closeRouteDialog()}><aside className="ai-drawer" role="dialog" aria-modal="true" aria-label="AI study buddy"><div className="drawer-top"><div><p className="eyebrow">A LITTLE HELP GOES A LONG WAY</p><h2>Study buddy <Sparkles size={21}/></h2></div><button className="icon-button" onClick={()=>closeRouteDialog()} aria-label="Close assistant"><X size={22}/></button></div><div className="ai-intro"><div className="ai-orb">✳</div><h3>Hi, curious human!</h3><p>Tell me what you're learning, your course code, or your budget. I'll help find real books from CampusShelf.</p></div><div className="suggested-questions">{['Books for IT03 under ₱700','A beginner-friendly programming book','Study materials for networking'].map(q=><button key={q} onClick={()=>setAiMessage(q)}>{q}</button>)}</div>{aiResponse&&<div className="ai-result"><span className="ai-result-label"><Sparkles size={14}/> {aiResponse.source==='gemini-grounded'?'GEMINI RECOMMENDATION':'BOOKSTORE SUGGESTION'}</span>{aiResponse.recommendations?.length?aiResponse.recommendations.map(item=><div key={item.id} className="ai-pick"><h4>{item.name}</h4><b>{peso(item.price)}</b><p>{item.reason||item.explanation||item.description||'Available in our campus collection.'}</p></div>):<p>{aiResponse.message||aiResponse.answer||'Try another topic or course code!'}</p>}</div>}<form className="ai-compose" onSubmit={sendAI}><textarea rows="3" maxLength="1000" value={aiMessage} onChange={e=>setAiMessage(e.target.value)} placeholder="What are you looking for?"/><button disabled={aiBusy||!aiMessage.trim()} className="primary-btn">{aiBusy?<LoaderCircle size={18} className="spin"/>:<Send size={18}/>} Ask now</button></form><p className="ai-disclaimer">AI-assisted suggestions use catalog data; always check product details before buying.</p></aside></div>
  )

  const assistantView = user?.role === 'admin' ? adminAssistant : (
    <StudyBuddy user={user} token={token} onClose={closeRouteDialog} />
  )

  const authView = (
    <AuthModal
      mode={path === '/register' ? 'register' : 'login'}
      onModeChange={next => navigate(`/${next}`, { replace: true, state: location.state })}
      onClose={closeAuth}
      onAuthenticated={authenticated}
    />
  )

  return <div className="app-shell">
    <div className="announcement"><span>✳</span> YOUR CAMPUS, YOUR BOOKS, YOUR NEXT BIG IDEA <span>✳</span></div>
    <header className="site-header"><div className="nav-inner">
      <Link className="wordmark" to="/" onClick={() => setMenuOpen(false)} aria-label="CampusShelf home"><span className="logo-mark"><BookOpen size={21} strokeWidth={2.4}/></span><span>campus<span className="wordmark-serif">shelf.</span></span></Link>
      <nav className={menuOpen?'nav-links is-open':'nav-links'} aria-label="Main navigation">
        <NavLink end to="/" onClick={() => setMenuOpen(false)}>Home</NavLink>
        <NavLink to="/products" onClick={() => setMenuOpen(false)}>Explore books</NavLink>
        <NavLink to="/ai-assistant" state={{ returnTo: location }} onClick={() => setMenuOpen(false)}>AI study buddy <Sparkles size={13}/></NavLink>
        {user?.role === 'customer' && <NavLink to="/orders" onClick={() => setMenuOpen(false)}>My orders</NavLink>}
        {user?.role !== 'admin' && <NavLink to="/favorites" onClick={() => setMenuOpen(false)}>My Favorites</NavLink>}
        {user?.role === 'admin' && <NavLink to="/admin" onClick={() => setMenuOpen(false)}>Admin</NavLink>}
      </nav>
      <div className="nav-actions">
        {user?<>
          <span className="user-greeting" aria-label={`Signed in as ${user.full_name||'Account'}`}><UserRound size={18}/><span>{user.full_name?.split(' ')[0]||'Account'}</span></span>
          <button className="sign-in" onClick={logout} title="Log out of CampusShelf">Logout</button>
        </>:<Link className="sign-in" to="/login" state={{ from: location, returnTo: location }} onClick={() => setMenuOpen(false)}>Sign in</Link>}
        {user?.role!=='admin'&&<button className="bag-trigger" onClick={openCart} aria-label={`Open bag, ${itemCount} items`}><ShoppingBag size={19}/><span>{itemCount}</span></button>}
        <button className="mobile-menu icon-button" onClick={()=>setMenuOpen(v=>!v)} aria-label="Toggle menu">{menuOpen?<X size={22}/>:<Menu size={22}/>}</button>
      </div>
    </div></header>

    <Routes>
      <Route path="/" element={home} />
      <Route path="/products" element={<main>{catalog}</main>} />
      <Route path="/products/:id" element={<ProductDetails renderProduct={renderProductDetails} />} />
      <Route path="/favorites" element={user?.role === 'admin' ? requireSession(null, 'customer') : favoritePage} />
      <Route path="/orders" element={requireSession(ordersPage, 'customer')} />
      <Route path="/orders/:id" element={requireSession(<OrderDetails token={token} />, 'customer')} />
      <Route path="/admin/*" element={requireSession(adminView, 'admin')} />
      <Route path="/cart" element={user?.role === 'admin' ? requireSession(null, 'customer') : cartView} />
      <Route path="/checkout" element={requireSession(cartView, 'customer')} />
      <Route path="/ai-assistant" element={requireSession(assistantView)} />
      <Route path="/login" element={authView} />
      <Route path="/register" element={authView} />
      <Route path="*" element={
        <main className="inner-page section-width">
          <h1>Page not found</h1>
          <p>This CampusShelf page may have moved.</p>
          <Link to="/products">Explore books</Link>
        </main>
      } />
    </Routes>

    <footer className="site-footer"><div className="footer-inner section-width"><div className="footer-brand"><div className="footer-logo"><BookOpen size={24}/> campus<span>shelf.</span></div><p>Your little corner of campus for big ideas and better book days.</p><div className="footer-doodles">✳ ✦ ✿</div></div><div className="footer-col"><h4>EXPLORE</h4><button onClick={goShop}>All books</button><button onClick={()=>{setCategory('Programming');goShop()}}>Programming</button><button onClick={()=>{setCategory('Textbooks');goShop()}}>Textbooks</button><button onClick={openStudyCompanion}>AI Study Buddy</button></div><div className="footer-col"><h4>YOUR SPACE</h4>{user?.role!=='admin'&&<><Link to="/orders">My orders</Link><button onClick={openCart}>My bag</button></>}<Link to="/login" state={{ from: location, returnTo: location }}>Account</Link></div><div className="footer-col"><h4>A HAPPY REMINDER</h4><p>You don't have to know everything. Just keep turning pages.</p></div></div><div className="footer-bottom section-width"><span>© {new Date().getFullYear()} CampusShelf · Made for learning</span><span>READ MORE. DREAM BIGGER. ✳</span></div></footer>

    {user?.role === 'customer' && <StudyReminderPopup user={user} onOpenBuddy={openStudyCompanion} />}

    {buyNowProduct && token && user?.role === 'customer' && !authOpen && (
      <BuyNow key={buyNowProduct.id} product={buyNowProduct} token={token} onCheckout={checkoutBuyNow}
        onClose={() => setBuyNowProduct(null)} />
    )}
    {reviewProduct && !authOpen && (
      <ProductReviews key={reviewProduct.id} product={reviewProduct} summary={reviewSummaries.get(reviewProduct.id)}
        token={token} role={user?.role} onClose={() => setReviewProduct(null)}
        onSignIn={() => setAuthOpen(true)} onReviewSaved={() => setReviewRefresh(value => value + 1)} />
    )}
    {authOpen && !authPage && <AuthModal onClose={closeAuth} onAuthenticated={authenticated} />}
    {welcomeOpen && path === '/' && <Welcome3D onEnter={enterWelcome} />}
    {toast&&<div className="toast" role="status"><span>✳</span>{toast}<button onClick={()=>setToast('')} aria-label="Dismiss notification"><X size={16}/></button></div>}
  </div>
}

export default function CampusShelfApp() {
  const hasRouter = useInRouterContext()
  const app = (
    <AuthProvider>
      <CartProvider>
        <App />
      </CartProvider>
    </AuthProvider>
  )
  if (hasRouter) return app

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      {app}
    </BrowserRouter>
  )
}
