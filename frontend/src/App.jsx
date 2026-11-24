
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen, ShoppingBag, Search, UserRound, Sparkles, X, Plus, Minus,
  Menu, ArrowUpRight, Heart, LogOut, Package, LayoutDashboard,
  Check, Clock3, CalendarDays, MessageCircle, Send, LoaderCircle,
  BookMarked, GraduationCap, Bookmark, LibraryBig, ShieldCheck, Filter,
} from 'lucide-react'
import { api, peso, sampleProducts } from './api'
import AdminProducts from './AdminProducts.jsx'
import StudyBuddy, { StudyReminderPopup } from './StudyBuddy.jsx'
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

function AuthModal({ onClose, onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [studentId, setStudentId] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  
async function submit(event) {
  event.preventDefault()
  setError('')

  if (!navigator.onLine) {
    setError('You are offline. Please connect to the internet to sign in or register.')
    return
  }

  setBusy(true)

  try {
    if (mode === 'register') {
      await api('/auth/register', {
        method: 'POST',
        body: { email, password, fullName, studentId: studentId || null }
      })
    }

    const result = await api('/auth/login', {
      method: 'POST',
      body: { email, password }
    })

    onAuthenticated(result)
  } catch (err) {
    setError(
      !navigator.onLine
        ? 'You are offline. Please reconnect and try again.'
        : err.message
    )
  } finally {
    setBusy(false)
  }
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
    <div className="modal-switch">{mode==='login'?'New around here?':'Already have an account?'} <button onClick={()=>{setMode(mode==='login'?'register':'login');setError('')}}>{mode==='login'?'Create an account':'Sign in'}</button></div>
  </Modal>
}

function ProductCard({ product, index, onAdd, disabled, canOrder = true }) {
  return <article className="product-card">
    <div className="product-visual"><div className="cover-shadow"><ProductCover product={product} index={index}/></div>
      <span className="card-chip">{product.course_codes?.[0] || 'CAMPUS'}</span>
      {canOrder&&<button className="round-add" onClick={() => onAdd(product)} title={disabled?'Sign in to add to cart':'Add to bag'} aria-label={`Add ${product.name} to bag`}><Plus size={21}/></button>}
    </div>
    <p className="product-category">{product.categories?.name || 'Campus collection'}</p>
    <h3>{product.name}</h3>
    <div className="product-meta"><strong>{peso(product.price)}</strong><span>{product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</span></div>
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

// NEW: PAYMENT RESULT PAGE
function PaymentResult({ token, onSignIn, onOrders, onHome }) {
  const orderId = new URLSearchParams(window.location.search).get('orderId')
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const checkPayment = useCallback(async () => {
    if (!orderId || !token) return
    setLoading(true)
    setError('')

   try {
  // Verify payment directly with Maya through the backend
  await api(`/payments/maya/verify/${orderId}`, {
    method: 'POST',
    token
  })

  // Get updated order status
  const updatedOrder = await api(`/orders/${orderId}`, {
    token
  })

  setOrder(updatedOrder)

} catch (err) {
  setError(err.message || 'Could not verify your payment.')
} finally {
  setLoading(false)
}
}, [orderId, token])
  useEffect(() => { checkPayment() }, [checkPayment])

  const status = order?.payment_status || 'pending'
  const paid = status === 'paid'
  const failed = ['failed', 'expired', 'cancelled'].includes(status)

  return <main style={{minHeight:'100vh',display:'grid',placeItems:'center',padding:20,background:'linear-gradient(135deg,#402640,#72576b)'}}>
    <section style={{width:'100%',maxWidth:560,padding:'clamp(24px,5vw,48px)',borderRadius:28,background:'#fffaf6',textAlign:'center',boxShadow:'0 25px 70px #14081440'}}>
      <div style={{width:80,height:80,margin:'0 auto 20px',borderRadius:24,display:'grid',placeItems:'center',background:'#f8e6dd'}}>
        {paid?<Check size={40} color="#27834f"/>:<Clock3 size={40} color="#a56b43"/>}
      </div>

      <p style={{color:'#c77965',fontSize:11,fontWeight:800,letterSpacing:2}}>CAMPUSSHELF · PAYMENT STATUS</p>

      <h1 style={{fontFamily:'Georgia,serif',color:'#402640',fontSize:'clamp(30px,6vw,45px)',margin:'18px 0'}}>
        {paid?'Payment Confirmed!':failed?'Payment Not Completed':'Payment Verification Pending'}
      </h1>

      <p style={{color:'#806d7c',lineHeight:1.7}}>
        {paid
          ? 'Your payment has been verified by CampusShelf. Thank you for your purchase!'
          : failed
            ? 'Your order is not marked as paid. Please review its status.'
            : 'Maya has returned you to CampusShelf. Your payment status must still be verified by our backend.'}
      </p>

      {order&&<div style={{margin:'24px 0',padding:20,borderRadius:16,background:'#f8f0eb',textAlign:'left'}}>
        <p>Order: {order.id?.slice(0,8)}</p>
        <p>Total: {peso(order.total)}</p>
        <strong style={{color:paid?'#27834f':'#a56b43'}}>Payment: {status.toUpperCase()}</strong>
      </div>}

      {error&&<p role="alert" style={{padding:12,borderRadius:10,background:'#ffe8e3',color:'#ba4f46'}}>{error}</p>}

      {!token
        ? <button type="button" onClick={onSignIn} style={{padding:'14px 22px',background:'#e6a08c',border:0,borderRadius:12,margin:8,cursor:'pointer'}}>Sign in to check order</button>
        : <button type="button" onClick={checkPayment} disabled={loading} style={{padding:'14px 22px',background:'#e6a08c',border:0,borderRadius:12,margin:8,cursor:'pointer'}}>{loading?'Checking...':'Check Again'}</button>
      }

      <button type="button" onClick={onOrders} style={{padding:'14px 22px',background:'#402640',color:'white',border:0,borderRadius:12,margin:8,cursor:'pointer'}}>View My Orders</button>
      <div><button type="button" onClick={onHome} style={{border:0,background:'transparent',color:'#a56b65',fontWeight:700,marginTop:18,cursor:'pointer'}}>Back to CampusShelf</button></div>
    </section>
  </main>
}

function App() {
  const [products,setProducts] = useState(sampleProducts)
  const [preview,setPreview] = useState(true)
  const [search,setSearch] = useState('')
  const [category,setCategory] = useState('All books')
  const [page,setPage] = useState('home')
  const isPaymentResultPage = ['/payment/success','/payment/failure','/payment/cancel'].includes(window.location.pathname)
  const [menuOpen,setMenuOpen] = useState(false)
  const [authOpen,setAuthOpen] = useState(false)
  const [welcomeOpen,setWelcomeOpen] = useState(true)
  const [cartOpen,setCartOpen] = useState(false)
  const [aiOpen,setAiOpen] = useState(false)
  const [studyBuddyOpen,setStudyBuddyOpen] = useState(false)
  const [cart,setCart] = useState({items:[]})
  const [orders,setOrders] = useState([])
  const [stats,setStats] = useState(null)
  const [adminOrders,setAdminOrders] = useState([])
  const [pickupSlots,setPickupSlots] = useState([])
  const [pickupId,setPickupId] = useState('')
  const [pickupDate, setPickupDate] = useState('')
  const [coupon,setCoupon] = useState('')
  const [busy,setBusy] = useState(false)
  const [toast,setToast] = useState('')
  const [aiMessage,setAiMessage] = useState('')
  const [aiResponse,setAiResponse] = useState(null)
  const [aiBusy,setAiBusy] = useState(false)
  const [token,setToken] = useState(()=>sessionStorage.getItem('campusshelf_token')||'')
  const [user,setUser] = useState(()=>{try{return JSON.parse(sessionStorage.getItem('campusshelf_user')||'null')}catch{return null}})
  const shopRef = useRef(null)
  const [retryingOrderId, setRetryingOrderId] = useState(null)
  

  const showToast = useCallback(message => {setToast(message)},[])
  useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(''),3600);return()=>clearTimeout(timer)},[toast])
  
useEffect(() => {
  let active = true;

  async function loadProducts() {
    try {
      const response = await api('/products?limit=50');

      const products = Array.isArray(response)
        ? response
        : response?.data;

      console.log('CampusShelf products:', products);

      if (active && Array.isArray(products)) {
        setProducts(products);
        setPreview(false);
      } else {
        console.error('Invalid products response:', response);
      }
    } catch (error) {
      console.error('Failed to load products:', error);

      if (active) {
        setPreview(true);
      }
    }
  }

  loadProducts();

  return () => {
    active = false;
  };
}, []);


  const loadCart = useCallback(async currentToken=>{
    if(!currentToken){setCart({items:[]});return}
    try {const data=await api('/cart',{token:currentToken});setCart(data||{items:[]})}
    catch {setCart({items:[]})}
  },[])
  useEffect(()=>{if(user?.role==='admin'){setCart({items:[]});return}loadCart(token)},[token,loadCart,user?.role])

  function authenticated(result){
    sessionStorage.setItem('campusshelf_token',result.token)
    sessionStorage.setItem('campusshelf_user',JSON.stringify(result.user))
    setToken(result.token);setUser(result.user);setAuthOpen(false)
    if(result.user?.role==='admin')setPage('admin')
    else setPage('home')
  }
  function logout(){
    if(!window.confirm('Are you sure you want to logout?'))return
    sessionStorage.removeItem('campusshelf_token')
    sessionStorage.removeItem('campusshelf_user')
    setToken('')
    setUser(null)
    setPage('home')
    setWelcomeOpen(false)
    setStudyBuddyOpen(false)
    setCart({items:[]})
    showToast('You have successfully logged out!')
  }
  function navigate(next){if(user?.role==='admin'&&next==='orders')next='admin';setPage(next);setMenuOpen(false);window.scrollTo({top:0,behavior:'smooth'});if(next==='orders'&&token)loadOrders();if(next==='admin'&&token)loadAdmin()}
  useEffect(()=>{if(page==='admin'&&token)loadAdmin()},[page,token])
  function enterWelcome(){
    setWelcomeOpen(false)
    navigate('home')
  }
  function goShop(){setPage('home');setMenuOpen(false);setTimeout(()=>shopRef.current?.scrollIntoView({behavior:'smooth'}),70)}
  function openStudyCompanion(){
    setMenuOpen(false)
    if(!user){setAuthOpen(true);return}
    if(user.role==='admin'){setAiOpen(true);return}
    setStudyBuddyOpen(true)
  }
  
async function retryMayaPayment(order) {
  if (!token) {
    setAuthOpen(true);
    return;
  }

  if (
    order.payment_status !== "unpaid" ||
    order.payment_reference ||
    retryingOrderId !== null
  ) {
    showToast("Please verify this order's payment status.");
    return;
  }

  if (!window.confirm("Retry Maya payment for this unpaid order?")) {
    return;
  }

  setRetryingOrderId(order.id);

  try {
    const result = await api(
      `/payments/maya/checkout/${encodeURIComponent(order.id)}`,
      {
        method: "POST",
        token
      }
    );

    if (!result?.redirectUrl) {
      throw new Error("No Maya checkout URL was returned.");
    }

    window.location.assign(result.redirectUrl);
  } catch (error) {
    console.error("Maya retry error:", error);
    showToast(error.message || "Unable to connect to Maya.");
  } finally {
    setRetryingOrderId(null);
  }
}

  async function addToCart(product){
    if(user?.role==='admin'){showToast('Admin accounts manage the bookstore and cannot place orders.');return}
    if(preview){showToast('Preview mode: start the backend to shop with live products.');return}
    if(!token){setAuthOpen(true);return}
    if(product.stock<=0){showToast('Sorry, this item is sold out.');return}
    try {const current=cart.items?.find(item=>item.product_id===product.id)?.quantity||0;const updated=await api(`/cart/${product.id}`,{method:'PATCH',token,body:{quantity:current+1}});setCart(updated);showToast('Added to your book bag!')}
    catch(err){showToast(err.message)}
  }
  async function updateCart(productId,quantity){
    if(user?.role==='admin')return
    try{const updated=await api(`/cart/${productId}`,{method:'PATCH',token,body:{quantity}});setCart(updated)}catch(err){showToast(err.message)}
  }
  async function clearCart(){if(user?.role==='admin')return;try{setCart(await api('/cart',{method:'DELETE',token}));showToast('Your bag is cleared.')}catch(err){showToast(err.message)}}
  async function openCart(){if(user?.role==='admin'){showToast('Admin accounts cannot shop.');return}setCartOpen(true);if(token){loadCart(token);try{setPickupSlots(await api('/pickup/slots'))}catch{setPickupSlots([])}}}
  async function checkout(){

if (!navigator.onLine) {
  showToast('You are offline. Please reconnect to complete checkout and pay with Maya.')
  return
}

    if(user?.role==='admin'){showToast('Only customer accounts can check out.');return}
    if(!token){setAuthOpen(true);return}
    if(!cart.items?.length)return
    setBusy(true)
    try{
      const order=await api('/orders/checkout',{method:'POST',token,body:{
        items:cart.items.map(item=>({productId:item.product_id,quantity:item.quantity})),
        ...(coupon.trim()?{couponCode:coupon.trim()}:{}),
        ...(pickupId?{pickupSlotId:pickupId}:{}),
        idempotencyKey:crypto.randomUUID(),
      }})
      await loadCart(token)
      const orderId=order.order_id||order.id
      setCartOpen(false)
      if(!orderId)throw new Error('Order created, but its ID was not returned. Check My Orders.')
      try{
        const payment=await api(`/payments/maya/checkout/${orderId}`,{method:'POST',token})
        if(!payment.redirectUrl)throw new Error('Maya did not return a checkout link.')
        window.location.assign(payment.redirectUrl)
      }catch(err){showToast(`Order ${orderId.slice(0,8)} created. Maya: ${err.message}`);navigate('orders')}
    }catch(err){showToast(err.message)}finally{setBusy(false)}
  }
  async function loadOrders(){try{setOrders(await api('/orders/mine',{token})||[])}catch(err){showToast(err.message)}}
  async function loadAdmin(){try{const [counts,allOrders]=await Promise.all([api('/admin/dashboard',{token}),api('/admin/orders',{token})]);setStats(counts);setAdminOrders(allOrders||[])}catch(err){showToast(err.message)}}
  async function refreshAdminProducts(){
    try{
      const updatedProducts=await api('/products?limit=50')
      if(Array.isArray(updatedProducts)){setProducts(updatedProducts);setPreview(false)}
      await loadAdmin()
    }catch(err){showToast(err.message)}
  }
  async function setOrderStatus(id,status){try{await api(`/admin/orders/${id}/status`,{method:'PATCH',token,body:{status}});showToast('Order status updated.');loadAdmin()}catch(err){showToast(err.message)}}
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

  // NEW: HANDLE MAYA PAYMENT RESULT URL
  if (isPaymentResultPage) {
    const leavePaymentPage = destination => {
      window.history.replaceState({}, '', '/')
      setWelcomeOpen(false)
      navigate(destination)
    }

    return <>
      <PaymentResult
        token={token}
        onSignIn={()=>setAuthOpen(true)}
        onOrders={()=>token?leavePaymentPage('orders'):setAuthOpen(true)}
        onHome={()=>leavePaymentPage('home')}
      />
      {authOpen&&<AuthModal onClose={()=>setAuthOpen(false)} onAuthenticated={authenticated}/>}
    </>
  }

  return <div className="app-shell">
    <div className="announcement"><span>✳</span> YOUR CAMPUS, YOUR BOOKS, YOUR NEXT BIG IDEA <span>✳</span></div>
    <header className="site-header"><div className="nav-inner">
      <button className="wordmark" onClick={()=>navigate('home')} aria-label="CampusShelf home"><span className="logo-mark"><BookOpen size={21} strokeWidth={2.4}/></span><span>campus<span className="wordmark-serif">shelf.</span></span></button>
      <nav className={menuOpen?'nav-links is-open':'nav-links'} aria-label="Main navigation">
        <button onClick={()=>navigate('home')} className={page==='home'?'active':''}>Home</button>
        <button onClick={goShop}>Explore books</button>
        <button onClick={openStudyCompanion}>AI study buddy <Sparkles size={13}/></button>
        {user?.role!=='admin'&&user&&<button onClick={()=>navigate('orders')} className={page==='orders'?'active':''}>My orders</button>}
        {user?.role==='admin'&&<button onClick={()=>navigate('admin')} className={page==='admin'?'active':''}>Admin</button>}
      </nav>
      <div className="nav-actions">
        {user?<>
          <span className="user-greeting" aria-label={`Signed in as ${user.full_name||'Account'}`}><UserRound size={18}/><span>{user.full_name?.split(' ')[0]||'Account'}</span></span>
          <button className="sign-in" onClick={logout} title="Log out of CampusShelf">Logout</button>
        </>:<button className="sign-in" onClick={()=>setAuthOpen(true)}>Sign in</button>}
        {user?.role!=='admin'&&<button className="bag-trigger" onClick={openCart} aria-label={`Open bag, ${itemCount} items`}><ShoppingBag size={19}/><span>{itemCount}</span></button>}
        <button className="mobile-menu icon-button" onClick={()=>setMenuOpen(v=>!v)} aria-label="Toggle menu">{menuOpen?<X size={22}/>:<Menu size={22}/>}</button>
      </div>
    </div></header>

    {page==='home'&&<>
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

        <section className="store-section section-width" id="shop" ref={shopRef}>
          <div className="section-heading"><div><p className="eyebrow"><span className="little-star">✳</span> THE GOOD STUFF</p><h2>Find your <em>next favorite.</em></h2><p>Curated essentials for curious minds and busy backpacks.</p></div><span className="section-stamp">FRESH PICKS <span>✳</span> JUST FOR YOU</span></div>
          <div className="catalog-toolbar"><div className="category-chips">{categories.map(name=><button key={name} className={category===name?'selected':''} onClick={()=>setCategory(name)}>{name}</button>)}</div><label className="catalog-search"><Search size={17}/><input aria-label="Search products" placeholder="Search collection" value={search} onChange={e=>setSearch(e.target.value)}/></label></div>
          {preview&&<div className="preview-notice"><span>✳ Preview catalog</span> Connect your Express backend at <code>localhost:5000</code> to shop real Supabase products and use Maya Checkout.</div>}
          {visibleProducts.length?<div className="product-grid">{visibleProducts.slice(0,12).map((product,index)=><ProductCard key={product.id} product={product} index={products.indexOf(product)} onAdd={addToCart} disabled={preview} canOrder={user?.role!=='admin'}/>)}</div>:<div className="empty-state"><Search size={32}/><h3>No books found, yet.</h3><p>Try another search or browse a different category.</p><button className="secondary-btn" onClick={()=>{setSearch('');setCategory('All books')}}>Clear filters</button></div>}
        </section>

        <section className="feature-band"><div className="section-width feature-band-inner"><div className="feature-orbit">✳<span>✦</span></div><div><p className="eyebrow">YOUR NEW FAVORITE STUDY PAL</p><h2>Stuck on what<br/>to read <em>next?</em></h2><p>Meet our AI study buddy. Tell it your course, your budget, or that topic you just can't figure out. It'll help you find something from our real bookstore shelves.</p><button className="dark-btn" onClick={openStudyCompanion}><Sparkles size={17}/> Ask the study buddy</button></div><div className="feature-card-3d"><div className="feature-bubble bubble-one">Any books for IT03?</div><div className="feature-bubble bubble-two">Let's find your perfect match ✨</div><div className="feature-mini-book">AI<br/>STUDY<br/>BUDDY <span>✳</span></div><div className="feature-chip">POWERED BY GEMINI</div></div></div></section>

        <section className="journal-section section-width"><div className="section-heading"><div><p className="eyebrow"><span className="little-star">✳</span> BETWEEN THE PAGES</p><h2>A little <em>campus inspiration.</em></h2><p>Thoughts, study rituals, and tiny reminders to keep going.</p></div></div><div className="journal-grid">{journal.map(entry=><article className="journal-card" key={entry.title}><div className={`journal-art ${entry.theme}`}><span>{entry.icon}</span><div className="journal-art-label">STORIES<br/>FOR<br/>STUDENTS.</div></div><div className="journal-info"><span>{entry.label} · {entry.read}</span><h3>{entry.title}</h3><p>{entry.copy}</p></div></article>)}</div></section>

        <section className="newsletter"><div className="newsletter-inner"><span className="newsletter-spark">✦</span><div><p className="eyebrow">ONE CHAPTER AT A TIME</p><h2>Make room for<br/><em>more wonder.</em></h2><p>You've got this semester. We've got your books.</p></div><button onClick={goShop} className="primary-btn">Explore the shelves</button><span className="newsletter-spark other">✳</span></div></section>
      </main>
    </>}

    {page === 'orders' && (
      <main className="inner-page section-width">
        <div className="inner-title">
          <p className="eyebrow">YOUR CAMPUS JOURNEY</p>
          <h1>Your <em>orders.</em></h1>
          <p>Little milestones, one book at a time.</p>
        </div>
        {!user ? (
          <div className="empty-state">
            <p>Sign in to see your orders.</p>
            <button className="primary-btn" onClick={() => setAuthOpen(true)}>Sign in</button>
          </div>
        ) : (
          <div className="orders-list">
            {orders.length ? orders.map(order => (
              <article className="order-row" key={order.id}>
                <div className="order-symbol"><Package size={24}/></div>
                <div className="order-main">
                  <h3>Order #{order.request_reference_number || order.id.slice(0, 8)}</h3>
                  <p>{order.order_items?.map(item => `${item.products?.name || 'Book'} ×${item.quantity}`).join(', ') || 'Campus books'}</p>
                  <small>{new Date(order.created_at).toLocaleDateString('en-PH', {dateStyle:'medium'})}</small>
                </div>
                <div className="order-end">
                  <strong>{peso(order.total)}</strong>
                  <span className={`status-pill status-${order.payment_status || 'pending'}`}>
                    Payment: {(order.payment_status || 'pending').toUpperCase()}
                  </span>
                  <span className={`status-pill status-${order.status || 'pending'}`}>
                    Order: {(order.status || 'pending').replaceAll('_', ' ').toUpperCase()}
                  </span>

{order.payment_status === 'unpaid' &&
  !order.payment_reference && (
    <button
      type="button"
      className="secondary-btn"
      disabled={retryingOrderId !== null}
      onClick={() => retryMayaPayment(order)}
    >
      {retryingOrderId === order.id
        ? 'Connecting to Maya...'
        : 'Retry Maya Payment'}
    </button>
  )}

                </div>
              </article>
            )) : (
              <div className="empty-state">
                <BookOpen size={36}/>
                <h3>Nothing here just yet.</h3>
                <p>Your next great read is waiting on the shelves.</p>
                <button className="secondary-btn" onClick={goShop}>Explore books</button>
              </div>
            )}
          </div>
        )}
      </main>
    )}


    {page==='admin'&&<main className="inner-page section-width"><div className="inner-title"><p className="eyebrow">BACKSTAGE AT THE BOOKSTORE</p><h1>Store <em>overview.</em></h1><p>Small details, big difference.</p></div>{user?.role!=='admin'?<div className="empty-state"><ShieldCheck size={40}/><h3>Admin access only</h3><p>Sign in with an administrator account to continue.</p></div>:<><div className="admin-stats">{[['Products',stats?.products,BookMarked],['Orders',stats?.orders,ShoppingBag],['Customers',stats?.users,UserRound],['Coupons',stats?.coupons,Bookmark]].map(([label,value,Icon])=><div className="admin-stat" key={label}><Icon size={24}/><span>{label}</span><strong>{value ?? '—'}</strong></div>)}</div><AdminProducts token={token} onChanged={refreshAdminProducts}/><h2 className="admin-subhead">Recent orders</h2><div className="orders-list">{adminOrders.map(order=><article className="order-row" key={order.id}><div className="order-symbol"><Package size={22}/></div><div className="order-main"><h3>{order.users?.full_name||'Customer'} · {order.request_reference_number||order.id.slice(0,8)}</h3><p>{order.order_items?.map(item=>item.products?.name).join(', ')}</p><small>Payment: {order.payment_status}</small></div><div className="order-end"><strong>{peso(order.total)}</strong><select aria-label="Order status" value={order.status} onChange={event=>setOrderStatus(order.id,event.target.value)}><option value="pending">Pending</option><option value="paid">Paid</option><option value="processing">Processing</option><option value="ready">Ready</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></div></article>)}</div></>}</main>}

    <footer className="site-footer"><div className="footer-inner section-width"><div className="footer-brand"><div className="footer-logo"><BookOpen size={24}/> campus<span>shelf.</span></div><p>Your little corner of campus for big ideas and better book days.</p><div className="footer-doodles">✳ ✦ ✿</div></div><div className="footer-col"><h4>EXPLORE</h4><button onClick={goShop}>All books</button><button onClick={()=>{setCategory('Programming');goShop()}}>Programming</button><button onClick={()=>{setCategory('Textbooks');goShop()}}>Textbooks</button><button onClick={openStudyCompanion}>AI Study Buddy</button></div><div className="footer-col"><h4>YOUR SPACE</h4>{user?.role!=='admin'&&<><button onClick={()=>user?navigate('orders'):setAuthOpen(true)}>My orders</button><button onClick={openCart}>My bag</button></>}<button onClick={()=>setAuthOpen(true)}>Account</button></div><div className="footer-col"><h4>A HAPPY REMINDER</h4><p>You don't have to know everything. Just keep turning pages.</p></div></div><div className="footer-bottom section-width"><span>© {new Date().getFullYear()} CampusShelf · Made for learning</span><span>READ MORE. DREAM BIGGER. ✳</span></div></footer>


{cartOpen && (
  <div
    className="drawer-overlay"
    onMouseDown={(event) =>
      event.target === event.currentTarget && setCartOpen(false)
    }
  >
    <aside
      className="cart-drawer"
      role="dialog"
      aria-modal="true"
      aria-label="Your book bag"
    >
      <div className="drawer-top">
        <div>
          <p className="eyebrow">YOUR HAPPY LITTLE HAUL</p>
          <h2>
            Your book bag <span>({itemCount})</span>
          </h2>
        </div>

        <button
          className="icon-button"
          onClick={() => setCartOpen(false)}
          aria-label="Close cart"
        >
          <X size={22} />
        </button>
      </div>

      {!user ? (
        <div className="empty-state">
          <ShoppingBag size={38} />
          <h3>Ready to fill your bag?</h3>
          <p>Sign in to save your picks and check out.</p>

          <button
            className="primary-btn"
            onClick={() => {
              setCartOpen(false);
              setAuthOpen(true);
            }}
          >
            Sign in
          </button>
        </div>
      ) : (
        <>
          <div className="drawer-items">
            {cart.items?.length ? (
              cart.items.map((item, index) => (
                <div className="cart-line" key={item.id}>
                  <div className="cart-cover">
                    <ProductCover
                      product={item.products || { name: "Book" }}
                      index={index}
                    />
                  </div>

                  <div className="cart-details">
                    <h3>{item.products?.name}</h3>
                    <span>{peso(item.products?.price)}</span>

                    <div className="quantity">
                      <button
                        onClick={() =>
                          updateCart(item.product_id, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                      >
                        <Minus size={14} />
                      </button>

                      <b>{item.quantity}</b>

                      <button
                        onClick={() =>
                          updateCart(item.product_id, item.quantity + 1)
                        }
                        aria-label="Increase quantity"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>

                  <strong>
                    {peso(
                      (item.products?.price || 0) * item.quantity
                    )}
                  </strong>
                </div>
              ))
            ) : (
              <div className="empty-state">
                <ShoppingBag size={38} />
                <h3>Your bag is a blank page.</h3>
                <p>Let's fill it with something wonderful.</p>

                <button
                  className="secondary-btn"
                  onClick={() => {
                    setCartOpen(false);
                    goShop();
                  }}
                >
                  Browse books
                </button>
              </div>
            )}
          </div>

          {cart.items?.length > 0 && (
            <div className="drawer-bottom">
              {/* COUPON CODE */}
              <label className="field-label">
                Coupon code
                <input
                  value={coupon}
                  onChange={(e) => setCoupon(e.target.value)}
                  placeholder="Have a code? Enter it here"
                />
              </label>

              {/* PICKUP DATE */}
              <label className="field-label">
                Pickup Date (optional)
                <input
                  type="date"
                  value={pickupDate}
                  min={new Date().toLocaleDateString("sv-SE", {
                    timeZone: "Asia/Manila"
                  })}
                  onChange={(e) => {
                    setPickupDate(e.target.value);
                    setPickupId("");
                  }}
                />
              </label>

              {/* PICKUP TIME */}
              <label className="field-label">
                Pickup Time (optional)
                <select
                  value={pickupId}
                  disabled={!pickupDate}
                  onChange={(e) => setPickupId(e.target.value)}
                >
                  <option value="">
                    {pickupDate
                      ? "Choose an available pickup time"
                      : "Select pickup date first"}
                  </option>

                  {pickupSlots
                    .filter(
                      (slot) =>
                        slot.is_active &&
                        slot.reserved_count < slot.capacity &&
                        new Date(slot.starts_at) > new Date() &&
                        new Date(slot.starts_at).toLocaleDateString(
                          "sv-SE",
                          { timeZone: "Asia/Manila" }
                        ) === pickupDate
                    )
                    .map((slot) => (
                      <option key={slot.id} value={slot.id}>
                        {new Date(slot.starts_at).toLocaleTimeString(
                          "en-PH",
                          {
                            hour: "numeric",
                            minute: "2-digit",
                            timeZone: "Asia/Manila"
                          }
                        )}
                        {" - "}
                        {new Date(slot.ends_at).toLocaleTimeString(
                          "en-PH",
                          {
                            hour: "numeric",
                            minute: "2-digit",
                            timeZone: "Asia/Manila"
                          }
                        )}
                      </option>
                    ))}
                </select>
              </label>

              {pickupDate && !pickupId && (
                <small>
                  Choose an available pickup time for your selected
                  date. If none appears, no slots are available.
                </small>
              )}

              {/* SUBTOTAL */}
              <div className="drawer-total">
                <span>Subtotal</span>
                <strong>{peso(subtotal)}</strong>
              </div>

              {/* STUDENT DISCOUNT */}
              {user.student_verified && (
                <p className="discount-hint">
                  <Check size={15} />
                  Verified student discount applies at checkout.
                </p>
              )}

              <p className="checkout-note">
                Final total, coupons, stock and student
                discounts are verified by the backend.
              </p>

              {/* MAYA CHECKOUT */}
              <button
                className="primary-btn full"
                disabled={busy || Boolean(pickupDate && !pickupId)}
                onClick={checkout}
              >
                {busy
                  ? "Preparing your checkout..."
                  : "Continue to Maya Checkout"}
              </button>

              <button
                className="clear-link"
                onClick={clearCart}
              >
                Clear bag
              </button>
            </div>
          )}
        </>
      )}
    </aside>
  </div>
)}

    {studyBuddyOpen&&user?.role==='customer'&&<StudyBuddy user={user} token={token} onClose={()=>setStudyBuddyOpen(false)}/>}
    {user?.role==='customer'&&<StudyReminderPopup user={user} onOpenBuddy={()=>setStudyBuddyOpen(true)}/>}
    {aiOpen&&<div className="drawer-overlay" onMouseDown={event=>event.target===event.currentTarget&&setAiOpen(false)}><aside className="ai-drawer" role="dialog" aria-modal="true" aria-label="AI study buddy"><div className="drawer-top"><div><p className="eyebrow">A LITTLE HELP GOES A LONG WAY</p><h2>Study buddy <Sparkles size={21}/></h2></div><button className="icon-button" onClick={()=>setAiOpen(false)} aria-label="Close assistant"><X size={22}/></button></div><div className="ai-intro"><div className="ai-orb">✳</div><h3>Hi, curious human!</h3><p>Tell me what you're learning, your course code, or your budget. I'll help find real books from CampusShelf.</p></div><div className="suggested-questions">{['Books for IT03 under ₱700','A beginner-friendly programming book','Study materials for networking'].map(q=><button key={q} onClick={()=>setAiMessage(q)}>{q}</button>)}</div>{aiResponse&&<div className="ai-result"><span className="ai-result-label"><Sparkles size={14}/> {aiResponse.source==='gemini-grounded'?'GEMINI RECOMMENDATION':'BOOKSTORE SUGGESTION'}</span>{aiResponse.recommendations?.length?aiResponse.recommendations.map(item=><div key={item.id} className="ai-pick"><h4>{item.name}</h4><b>{peso(item.price)}</b><p>{item.reason||item.explanation||item.description||'Available in our campus collection.'}</p></div>):<p>{aiResponse.message||aiResponse.answer||'Try another topic or course code!'}</p>}</div>}<form className="ai-compose" onSubmit={sendAI}><textarea rows="3" maxLength="1000" value={aiMessage} onChange={e=>setAiMessage(e.target.value)} placeholder="What are you looking for?"/><button disabled={aiBusy||!aiMessage.trim()} className="primary-btn">{aiBusy?<LoaderCircle size={18} className="spin"/>:<Send size={18}/>} Ask now</button></form><p className="ai-disclaimer">AI-assisted suggestions use catalog data; always check product details before buying.</p></aside></div>}
    {authOpen&&<AuthModal onClose={()=>setAuthOpen(false)} onAuthenticated={authenticated}/>}
    {welcomeOpen&&<Welcome3D onEnter={enterWelcome}/>}
    {toast&&<div className="toast" role="status"><span>✳</span>{toast}<button onClick={()=>setToast('')} aria-label="Dismiss notification"><X size={16}/></button></div>}
  </div>
}

export default App



