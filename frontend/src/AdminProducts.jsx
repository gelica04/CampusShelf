import React, { useEffect, useMemo, useState } from 'react'
import { Pencil, Plus, Search, Trash2, X, RefreshCw, PackagePlus, CheckCircle2 } from 'lucide-react'
import { api, peso } from './api'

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

  async function refresh(){
    setLoading(true);setError('')
    try {
      const [items,cats]=await Promise.all([
        api('/products?limit=200'),api('/admin/categories',{token})
      ])
      setProducts(Array.isArray(items)?items:[])
      setCategories(Array.isArray(cats)?cats:[])
    }catch(err){setError(err.message)}finally{setLoading(false)}
  }
  useEffect(()=>{refresh()},[token])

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
    {notice&&<div className="crud-notice success"><CheckCircle2 size={17}/>{notice}</div>}
    {error&&!formOpen&&<div className="crud-notice error" role="alert">{error}</div>}
    <div className="crud-table-wrap"><table className="crud-table"><thead><tr><th>PRODUCT</th><th>CATEGORY</th><th>PRICE</th><th>STOCK</th><th>ACTIONS</th></tr></thead><tbody>
      {filtered.map(p=><tr key={p.id}><td><strong>{p.name}</strong><small>{p.sku}</small></td><td>{p.categories?.name||'—'}</td><td>{peso(p.price)}</td><td>{p.stock}</td><td><div className="crud-row-actions"><button aria-label={`Edit ${p.name}`} onClick={()=>edit(p)} disabled={busy}><Pencil size={16}/> Edit</button><button className="danger" aria-label={`Archive ${p.name}`} disabled={busy} onClick={()=>archive(p)}><Trash2 size={16}/> Archive</button></div></td></tr>)}
      {!loading&&filtered.length===0&&<tr><td colSpan="5" className="crud-empty">No products found.</td></tr>}
      {loading&&<tr><td colSpan="5" className="crud-empty">Loading products...</td></tr>}
    </tbody></table></div>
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
