import { useEffect, useMemo, useRef, useState } from 'react'
import { Pencil, Plus, Search, Trash2, X, RefreshCw, PackagePlus, CheckCircle2 } from 'lucide-react'
import { api, peso } from './api'
import './inventory-alerts.css'

const emptyForm = {name:'',sku:'',description:'',categoryId:'',price:'',stock:'0',courseCodes:'',isActive:true,isPreorder:false,releaseDate:''}

function fromProduct(product) {
  return {
    name:product.name,sku:product.sku,description:product.description||'',
    categoryId:product.category_id||'',price:String(product.price),stock:String(product.stock),
    courseCodes:(product.course_codes||[]).join(', '),isActive:product.is_active!==false,
    isPreorder:!!product.is_preorder,releaseDate:product.release_date?.slice(0,16)||''
  }
}

function toPayload(form) {
  return {
    name:form.name.trim(),sku:form.sku.trim(),description:form.description.trim(),
    categoryId:form.categoryId,price:Number(form.price),stock:Number(form.stock),
    courseCodes:form.courseCodes.split(',').map(v=>v.trim()).filter(Boolean),
    isActive:form.isActive,isPreorder:form.isPreorder,
    releaseDate:form.releaseDate?new Date(form.releaseDate).toISOString():null
  }
}

const lowStockLimit = 5
const pageSize = 200

async function listActiveProducts() {
  const products = new Map()
  for (let offset = 0; ; offset += pageSize) {
    const page = await api(`/products?limit=${pageSize}&offset=${offset}`)
    if (!Array.isArray(page)) throw new Error('Product stock is unavailable.')
    const previousCount = products.size
    for (const product of page) products.set(product.id, product)
    if (page.length < pageSize || products.size === previousCount) return [...products.values()]
  }
}

function InventoryAlerts({ products, loading, error, onRestock, disabled }) {
  const alerts = products.filter(product => product.is_active !== false
    && Number.isInteger(product.stock) && product.stock >= 0 && product.stock <= lowStockLimit)
    .sort((first, second) => first.stock - second.stock || first.name.localeCompare(second.name))
  const soldOut = alerts.filter(product => product.stock === 0).length

  return (
    <section className="inventory-alerts" aria-labelledby="inventory-alerts-title" aria-busy={loading}>
      <div className="inventory-alerts-header">
        <h3 id="inventory-alerts-title">Inventory alerts</h3>
        {!loading && !error && (
          <div className="inventory-alerts-counts" role="status">
            <span className="status-pill inventory-alert--low">Low Stock · {alerts.length - soldOut}</span>
            <span className="status-pill inventory-alert--sold-out">Sold Out · {soldOut}</span>
          </div>
        )}
      </div>
      {!alerts.length && (
        <p className="inventory-alerts-message">
          {loading ? 'Checking stock…' : error ? 'Refresh to check current stock.' : 'No low-stock or sold-out products.'}
        </p>
      )}
      {!!alerts.length && (
        <ul className="inventory-alerts-list">
          {alerts.map(product => (
            <li key={product.id}>
              <div className="inventory-alerts-product">
                <strong>{product.name}</strong>
                <small>{product.sku} · {product.stock} {product.stock === 1 ? 'copy' : 'copies'} left</small>
              </div>
              <div className="inventory-alerts-row-actions">
                {product.stock === 0
                  ? <span className="status-pill inventory-alert--sold-out">Sold Out</span>
                  : <span className="status-pill inventory-alert--low">Low Stock</span>}
                <button className="secondary-btn" type="button" disabled={disabled || loading}
                  aria-label={`Restock ${product.name}`} onClick={() => onRestock(product.id)}>
                  Restock
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function RestockDialog({ product, onClose, onSave }) {
  const dialog = useRef(null)
  const savingStock = useRef(false)
  const [quantity, setQuantity] = useState(String(product.stock))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const modal = dialog.current
    modal.showModal()
    return () => modal.close()
  }, [])

  function close() {
    if (!savingStock.current) onClose()
  }

  async function submit(event) {
    event.preventDefault()
    if (savingStock.current) return
    savingStock.current = true
    setSaving(true)
    setError('')
    try {
      await onSave(product, Number(quantity))
      onClose()
    } catch (error) {
      setError(error.message)
    } finally {
      savingStock.current = false
      setSaving(false)
    }
  }

  return (
    <dialog ref={dialog} className="modal inventory-dialog" aria-labelledby="restock-title"
      onCancel={event => { event.preventDefault(); close() }}>
      <h2 className="modal-title" id="restock-title">Restock product</h2>
      <p className="inventory-dialog-product"><strong>{product.name}</strong></p>
      <p className="inventory-dialog-current">Current stock: {product.stock}</p>
      <form className="crud-form" onSubmit={submit}>
        <label className="wide">
          New total stock
          <input autoFocus required type="number" inputMode="numeric" min="0" max="2147483647" step="1"
            value={quantity} onChange={event => setQuantity(event.target.value)} disabled={saving} />
        </label>
        {error && <div className="form-error wide" role="alert">{error}</div>}
        <div className="crud-form-actions wide">
          <button className="secondary-btn" type="button" onClick={close} disabled={saving}>Cancel</button>
          <button className="primary-btn" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save stock'}</button>
        </div>
      </form>
    </dialog>
  )
}

export default function AdminProducts({token,onChanged}) {
  const [products,setProducts]=useState([])
  const [categories,setCategories]=useState([])
  const [query,setQuery]=useState('')
  const [form,setForm]=useState(emptyForm)
  const [editing,setEditing]=useState(null)
  const [formOpen,setFormOpen]=useState(false)
  const [busy,setBusy]=useState(false)
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const [categoryName,setCategoryName]=useState('')
  const [addingCategory,setAddingCategory]=useState(false)
  const [restockId, setRestockId] = useState(null)
  const refreshId = useRef(0)
  const restockProduct = products.find(product => product.id === restockId)

  async function refresh() {
    const current = ++refreshId.current
    setLoading(true)
    setError('')
    try {
      const [items, cats] = await Promise.all([
        listActiveProducts(), api('/admin/categories', { token }),
      ])
      if (current === refreshId.current) {
        setProducts(items)
        setCategories(Array.isArray(cats) ? cats : [])
      }
      return items
    } catch (error) {
      if (current === refreshId.current) setError(error.message)
    } finally {
      if (current === refreshId.current) setLoading(false)
    }
  }

  useEffect(() => {
    refresh()
    return () => { refreshId.current += 1 }
  }, [token])

  async function saveStock(product, stock) {
    setNotice('')
    try {
      const saved = await api(`/admin/products/${encodeURIComponent(product.id)}/stock`, {
        method: 'PATCH', token, body: { stock, expectedStock: product.stock },
      })
      setProducts(items => items.map(current => current.id === product.id
        ? { ...current, stock: saved.stock }
        : current))
      setNotice(`Stock updated to ${saved.stock} for ${product.name}.`)
      onChanged?.()
    } catch (error) {
      const refreshed = await refresh()
      if (refreshed && !refreshed.some(current => current.id === product.id)) {
        setRestockId(null)
        setError(error.message)
      }
      throw error
    }
  }

  function add(){setForm({...emptyForm,categoryId:categories[0]?.id||''});setEditing(null);setError('');setFormOpen(true)}
  function edit(product){setForm(fromProduct(product));setEditing(product.id);setError('');setFormOpen(true)}
  function close(){if(!busy)setFormOpen(false)}
  function change(field,value){setForm(old=>({...old,[field]:value}))}

  async function save(event){
    event.preventDefault();setError('');setNotice('')
    if(!form.categoryId){setError('Select a product category first.');return}
    if(!Number.isFinite(Number(form.price))||Number(form.price)<0||!Number.isInteger(Number(form.stock))||Number(form.stock)<0){setError('Price and stock must be valid non-negative numbers.');return}
    setBusy(true)
    try{
      await api(editing?`/products/${editing}`:'/products',{
        method:editing?'PATCH':'POST',token,body:toPayload(form)
      })
      setFormOpen(false)
      setNotice(editing?'Product updated successfully.':'Product added successfully.')
      await refresh()
      onChanged?.()
    }catch(err){setError(err.message)}finally{setBusy(false)}
  }

  async function archive(product){
    if(!window.confirm(`Archive “${product.name}”? It will be hidden from the storefront, but historical orders stay intact.`))return
    setBusy(true);setError('');setNotice('')
    try{
      await api(`/products/${product.id}`,{method:'DELETE',token})
      setNotice('Product archived successfully.')
      await refresh()
      onChanged?.()
    }catch(err){setError(err.message)}finally{setBusy(false)}
  }

  async function createCategory(event){
    event.preventDefault()
    if(categoryName.trim().length<2)return
    setBusy(true);setError('')
    try{
      const created=await api('/admin/categories',{method:'POST',token,body:{name:categoryName.trim()}})
      const cats=await api('/admin/categories',{token})
      setCategories(cats||[])
      setForm(old=>({...old,categoryId:created?.id||old.categoryId}))
      setCategoryName('');setAddingCategory(false);setNotice('New category created.')
    }catch(err){setError(err.message)}finally{setBusy(false)}
  }

  const filtered=useMemo(()=>products.filter(p=>(`${p.name} ${p.sku} ${p.categories?.name||''}`).toLowerCase().includes(query.toLowerCase())),[products,query])

  return <section className="crud-section" aria-label="Product management">
    <div className="crud-heading"><div><p className="eyebrow">CREATE · READ · UPDATE · ARCHIVE</p><h2>Manage <em>products.</em></h2><p>Add products, change details and stock, or archive books that are no longer for sale.</p></div><button className="primary-btn" onClick={add}><Plus size={17}/> Add product</button></div>
    <div className="crud-tools"><label className="catalog-search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search by title, SKU, or category"/></label><button className="secondary-btn" disabled={loading||busy} onClick={refresh}><RefreshCw size={16}/> Refresh</button></div>
    {notice&&<div className="crud-notice success" role="status"><CheckCircle2 size={17}/>{notice}</div>}
    <InventoryAlerts products={products} loading={loading} error={error}
      disabled={busy} onRestock={setRestockId} />
    {error&&!formOpen&&<div className="crud-notice error" role="alert">{error}</div>}
    <div className="crud-table-wrap"><table className="crud-table"><thead><tr><th>PRODUCT</th><th>CATEGORY</th><th>PRICE</th><th>STOCK</th><th>ACTIONS</th></tr></thead><tbody>
      {filtered.map(p=><tr key={p.id}><td><strong>{p.name}</strong><small>{p.sku}</small></td><td>{p.categories?.name||'—'}</td><td>{peso(p.price)}</td><td>{p.stock}</td><td><div className="crud-row-actions"><button aria-label={`Edit ${p.name}`} onClick={()=>edit(p)} disabled={busy}><Pencil size={16}/> Edit</button><button className="danger" aria-label={`Archive ${p.name}`} disabled={busy} onClick={()=>archive(p)}><Trash2 size={16}/> Archive</button></div></td></tr>)}
      {!loading&&filtered.length===0&&<tr><td colSpan="5" className="crud-empty">No products found.</td></tr>}
      {loading&&<tr><td colSpan="5" className="crud-empty">Loading products...</td></tr>}
    </tbody></table></div>
    {restockProduct && <RestockDialog key={restockProduct.id} product={restockProduct}
      onSave={saveStock} onClose={() => setRestockId(null)} />}
    {formOpen&&<div className="modal-backdrop" onMouseDown={event=>event.target===event.currentTarget&&close()}><div className="modal modal-wide crud-modal" role="dialog" aria-modal="true" aria-label={editing?'Edit product':'Add product'}><button className="icon-button modal-close" aria-label="Close form" onClick={close}><X size={20}/></button><div className="modal-icon"><PackagePlus size={25}/></div><p className="eyebrow">ADMIN PRODUCT MANAGEMENT</p><h2 className="modal-title">{editing?'Edit this book.':'Add a new book.'}</h2>
      <form className="crud-form" onSubmit={save}><label>Product name<input required minLength="2" maxLength="150" value={form.name} onChange={e=>change('name',e.target.value)} placeholder="e.g. JavaScript for Beginners"/></label><label>SKU<input required minLength="2" maxLength="50" value={form.sku} onChange={e=>change('sku',e.target.value)} placeholder="e.g. CB-021"/></label>
        <label className="wide">Description<textarea maxLength="1000" rows="3" value={form.description} onChange={e=>change('description',e.target.value)} placeholder="Describe your book or school supply"/></label>
        <label className="wide">Category<select required value={form.categoryId} onChange={e=>change('categoryId',e.target.value)}><option value="">Select category</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <div className="wide"><button type="button" className="crud-text-button" onClick={()=>setAddingCategory(v=>!v)}><Plus size={14}/> Create new category</button>{addingCategory&&<div className="category-create"><input value={categoryName} onChange={e=>setCategoryName(e.target.value)} placeholder="New category name" minLength="2" maxLength="100"/><button type="button" disabled={busy||categoryName.trim().length<2} onClick={createCategory}>Add category</button></div>}</div>
        <label>Price (PHP)<input required type="number" min="0" step="0.01" value={form.price} onChange={e=>change('price',e.target.value)}/></label><label>Stock quantity<input required type="number" min="0" step="1" value={form.stock} onChange={e=>change('stock',e.target.value)}/></label>
        <label className="wide">Course codes (comma-separated)<input value={form.courseCodes} onChange={e=>change('courseCodes',e.target.value)} placeholder="e.g. IT01, IT02"/></label>
        <label className="crud-check"><input type="checkbox" checked={form.isActive} onChange={e=>change('isActive',e.target.checked)}/> Available in store</label><label className="crud-check"><input type="checkbox" checked={form.isPreorder} onChange={e=>change('isPreorder',e.target.checked)}/> Pre-order item</label>
        {form.isPreorder&&<label className="wide">Release date (optional)<input type="datetime-local" value={form.releaseDate} onChange={e=>change('releaseDate',e.target.value)}/></label>}
        {error&&<div className="form-error wide" role="alert">{error}</div>}
        <div className="crud-form-actions wide"><button type="button" className="secondary-btn" onClick={close}>Cancel</button><button type="submit" className="primary-btn" disabled={busy}>{busy?'Saving...':editing?'Save changes':'Create product'}</button></div>
      </form>
    </div></div>}
  </section>
}
