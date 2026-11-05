import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Browser } from '@capacitor/browser'
import { Capacitor } from '@capacitor/core'
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronRight, Heart, Leaf, MapPin, Minus, Plus, Search, ShoppingBag, SlidersHorizontal, Sparkles, X } from 'lucide-react'
import menuData from '../public/menu.json'
import type { DeliveryLocation } from './types'
const LocationPicker = lazy(() => import('./LocationPicker'))

type Variant = { id: string; side: string; available: number }
type Product = { key: string; name: string; price: number; sides: boolean; fixedSide?: string; variants?: Variant[]; available?: number; promoStock?: boolean; description?: string; subtitle?: string; tags?: string[]; image?: string; order?: number }
type Group = { id: string; name: string; items: Product[] }
type CartEntry = { product: Product; sides: string[] }
const groups = (menuData as { groups: Group[] }).groups
const products = (menuData as { items: Product[] }).items
const whatsapp = '18092686629'
const money = (value: number) => new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP', maximumFractionDigits: 0 }).format(value)
function openExternal(url: string) { if (Capacitor.isNativePlatform()) void Browser.open({ url }); else window.open(url, '_blank', 'noopener,noreferrer') }

function App() {
  const [category, setCategory] = useState('Todos')
  const [search, setSearch] = useState('')
  const [searching, setSearching] = useState(false)
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [favorites, setFavorites] = useState<string[]>([])
  const [cart, setCart] = useState<CartEntry[]>(() => { try { return JSON.parse(localStorage.getItem('easymeal-cart') || '[]') } catch { return [] } })
  const [active, setActive] = useState<Product | null>(null)
  const [selectedSides, setSelectedSides] = useState<string[]>([])
  const [cartOpen, setCartOpen] = useState(false)
  const [checkout, setCheckout] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [note, setNote] = useState('')
  const [toast, setToast] = useState('')
  const [deliveryLocation, setDeliveryLocation] = useState<DeliveryLocation | null>(() => { try { return JSON.parse(localStorage.getItem('easymeal-location') || 'null') } catch { return null } })
  const [locationOpen, setLocationOpen] = useState(false)

  useEffect(() => { localStorage.setItem('easymeal-cart', JSON.stringify(cart)) }, [cart])
  useEffect(() => { if (deliveryLocation) localStorage.setItem('easymeal-location', JSON.stringify(deliveryLocation)); else localStorage.removeItem('easymeal-location') }, [deliveryLocation])
  useEffect(() => { if (toast) { const timer = setTimeout(() => setToast(''), 2200); return () => clearTimeout(timer) } }, [toast])
  const categories = ['Todos', ...groups.map(group => group.name)]
  const visible = useMemo(() => products.filter(product => {
    const group = groups.find(item => item.items.some(entry => entry.key === product.key))
    const inCategory = category === 'Todos' || group?.name === category
    const inSearch = `${product.name} ${product.description || ''} ${(product.tags || []).join(' ')}`.toLowerCase().includes(search.toLowerCase())
    return inCategory && inSearch && (!favoritesOnly || favorites.includes(product.key))
  }), [category, search, favoritesOnly, favorites])
  const count = cart.length
  const subtotal = cart.reduce((sum, entry) => sum + entry.product.price, 0)
  const categoryLabel = category === 'Todos' ? 'Nuestro menú' : category

  function openProduct(product: Product) {
    setActive(product)
    setSelectedSides(product.fixedSide ? [product.fixedSide] : product.sides && product.variants?.length ? [product.variants[0].side] : [])
  }
  function addProduct(product: Product, sides: string[]) {
    setCart(current => [...current, { product, sides }])
    setActive(null)
    setToast(`${product.name} agregado al pedido`)
  }
  function changeQty(index: number, delta: number) {
    setCart(current => { const copy = [...current]; if (delta < 0) copy.splice(index, 1); return copy })
  }
  function toggleFavorite(key: string) { setFavorites(current => current.includes(key) ? current.filter(item => item !== key) : [...current, key]) }
  function sendOrder() {
    if (!name.trim() || !phone.trim()) return
    const lines = cart.map(({ product, sides }) => `• ${product.name}${sides.length ? ` — ${sides.join(', ')}` : ''} · ${money(product.price)}`)
    const locationText = deliveryLocation ? `\n\nEntrega: ${deliveryLocation.address}${deliveryLocation.reference ? `, ${deliveryLocation.reference}` : ''}\nUbicación: https://maps.google.com/?q=${deliveryLocation.lat},${deliveryLocation.lng}` : ''
    const message = `Hola Easy Meal, quiero realizar este pedido:\n\n${lines.join('\n')}\n\nTotal: ${money(subtotal)}\n\nNombre: ${name}\nTeléfono: ${phone}${locationText}${note ? `\nNota: ${note}` : ''}`
    openExternal(`https://api.whatsapp.com/send?phone=${whatsapp}&text=${encodeURIComponent(message)}`)
    setCheckout(false); setCartOpen(false)
  }
  const getAvailability = (p: Product) => p.available ?? (p.variants?.length ? p.variants.reduce((sum, variant) => sum + variant.available, 0) : null)

  return <div className="app-shell">
    <header className="topbar">
      <button className="brand" onClick={() => { setCategory('Todos'); setFavoritesOnly(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }} aria-label="Easy Meal inicio"><img className="brand-logo" src="/images/easymeal-logo.png" alt="Easy Meal"/></button>
      <button className="location-pill" onClick={() => setLocationOpen(true)}><MapPin size={15}/><span>{deliveryLocation?.label || 'Agregar dirección'}</span><ChevronDown size={14}/></button>
      <button className="header-cart" onClick={() => setCartOpen(true)} aria-label={`Carrito, ${count} platos`}><ShoppingBag size={19}/>{count > 0 && <b>{count}</b>}</button>
    </header>

    <main>
      <section className="hero">
        <div className="hero-copy"><div className="eyebrow"><span className="pulse-dot"/> COMIDA REAL, DÍAS MÁS FÁCILES</div><h1>Come bien.<br/><em>Vive ligero.</em></h1><p>Platos frescos, preparados con cariño y listos para acompañar tu semana.</p><button className="hero-cta" onClick={() => document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' })}>Explorar menú <ArrowRight size={16}/></button><div className="hero-foot"><span><Check size={13}/> Ingredientes reales</span><span><Check size={13}/> Hecho en casa</span></div></div>
        <div className="hero-art"><div className="art-halo"/><div className="art-card art-back"><span>FRESH<br/>EVERY DAY</span><Leaf size={24}/></div><img src="/images/product-1.jpg" alt="Bowl Easy Meal con salmón"/><div className="art-sticker"><Sparkles size={14}/> Bienestar<br/>en cada bocado</div><div className="art-seal">EASY<br/>MEAL</div></div>
        <div className="hero-index">01 <span/> 04</div>
      </section>

      <section className="benefits"><div><span className="benefit-icon mint"><Leaf size={17}/></span><p><b>Balanceado</b><small>Nutrición que se disfruta</small></p></div><i/><div><span className="benefit-icon peach"><Sparkles size={17}/></span><p><b>Listo para ti</b><small>Calienta y disfruta</small></p></div><i/><div><span className="benefit-icon yellow"><Heart size={17}/></span><p><b>Hecho con amor</b><small>Ingredientes de calidad</small></p></div></section>

      <section className="menu-section" id="menu">
        <div className="section-heading"><div><span className="eyebrow muted">EL MENÚ DE HOY</span><h2>Algo rico te espera<span>.</span></h2><p>Elige tus favoritos y nosotros nos encargamos del resto.</p></div><button className={`favorite-filter ${favoritesOnly ? 'selected' : ''}`} onClick={() => setFavoritesOnly(!favoritesOnly)}><Heart size={16} fill={favoritesOnly ? 'currentColor' : 'none'}/><span>Mis favoritos</span></button></div>
        <div className="toolbar"><div className="category-list">{categories.map((item, index) => <button key={item} className={`category-chip ${category === item ? 'active' : ''}`} onClick={() => setCategory(item)}>{index === 0 && <SlidersHorizontal size={14}/ >}{item}</button>)}</div><div className={`search-box ${searching ? 'search-open' : ''}`}><button onClick={() => { setSearching(true); document.getElementById('menu-search')?.focus() }} aria-label="Buscar"><Search size={17}/></button><input id="menu-search" placeholder="Buscar plato..." value={search} onFocus={() => setSearching(true)} onChange={event => setSearch(event.target.value)} onBlur={() => { if (!search) setSearching(false) }}/>{search && <button onClick={() => setSearch('')} aria-label="Limpiar búsqueda"><X size={15}/></button>}</div></div>
        <div className="list-title"><h3>{categoryLabel}<span> ({visible.length})</span></h3><small>Precios en pesos dominicanos</small></div>
        {visible.length ? <div className="product-grid">{visible.map(product => {const available = getAvailability(product); const isFav = favorites.includes(product.key); return <article className="product-card" key={product.key}>
          <button className={`product-photo ${product.image ? '' : 'no-image'}`} onClick={() => openProduct(product)} aria-label={`Ver ${product.name}`}>{product.image && <img src={product.image} alt={product.name} onError={event => { event.currentTarget.style.opacity = '0'; event.currentTarget.parentElement?.classList.add('no-image') }}/>}<span className="photo-shade"/>{product.tags?.[0] && <span className="product-tag">{product.tags[0]}</span>}<span className="photo-open"><ArrowRight size={14}/></span></button>
          <button className={`heart-button ${isFav ? 'liked' : ''}`} onClick={() => toggleFavorite(product.key)} aria-label={isFav ? 'Quitar de favoritos' : 'Agregar a favoritos'}><Heart size={16} fill={isFav ? 'currentColor' : 'none'}/></button>
          <div className="product-info"><div className="product-kicker">{groups.find(group => group.items.some(entry => entry.key === product.key))?.name || 'Easy Meal'}</div><h4>{product.name}</h4><p className="product-description">{product.description || product.subtitle || (product.sides ? 'Elige tu acompañante favorito.' : 'Preparado fresco para disfrutar.')}</p><div className="product-bottom"><div><strong>{money(product.price)}</strong>{available !== null && available < 6 && <small className="stock-note">Quedan {available}</small>}</div><button className="add-button" onClick={() => openProduct(product)} aria-label={`Agregar ${product.name}`}><Plus size={17}/></button></div></div>
        </article>})}</div> : <div className="empty-state"><span>♡</span><h3>No encontramos platos</h3><p>Prueba otra categoría o una búsqueda diferente.</p><button onClick={() => { setSearch(''); setCategory('Todos'); setFavoritesOnly(false) }}>Ver todo el menú</button></div>}
      </section>

      <section className="bottom-promo"><div className="promo-leaf"><Leaf size={27}/></div><div><span>UN DETALLE PARA TI</span><h3>Arma tu semana a tu manera.</h3><p>Combina tus platos favoritos y crea una rutina que te haga bien.</p></div><button onClick={() => { setCategory('Todos'); document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' }) }}>Elegir platos <ArrowRight size={16}/></button></section>
    </main>
    <footer><span className="footer-brand">easymeal<i>.</i></span><span>Comida real para una vida en balance.</span><button className="footer-help" onClick={() => openExternal(`https://api.whatsapp.com/send?phone=${whatsapp}&text=${encodeURIComponent('Hola, necesito ayuda con mi pedido Easy Meal.')}`)}>¿Necesitas ayuda? <ArrowRight size={13}/></button></footer>

    {count > 0 && <div className="cart-bar"><button className="cart-bar-icon" onClick={() => setCartOpen(true)}><ShoppingBag size={20}/><b>{count}</b></button><button className="cart-bar-summary" onClick={() => setCartOpen(true)}><span>Ver mi pedido</span><small>{count} {count === 1 ? 'plato' : 'platos'} · {money(subtotal)}</small></button><button className="cart-bar-next" onClick={() => { setCartOpen(true); setCheckout(true) }}><ArrowRight size={18}/></button></div>}

    {active && <div className="overlay" onClick={() => setActive(null)}><section className="detail-sheet" onClick={event => event.stopPropagation()}><div className="sheet-handle"/><button className="close-button" onClick={() => setActive(null)} aria-label="Cerrar"><X size={19}/></button><div className={`detail-photo ${active.image ? '' : 'no-image'}`}>{active.image && <img src={active.image} alt={active.name}/>}<span className="product-tag">{active.tags?.[0] || 'Preparado fresco'}</span></div><div className="detail-content"><div className="product-kicker">{groups.find(group => group.items.some(entry => entry.key === active.key))?.name || 'Easy Meal'}</div><h2>{active.name}</h2><p>{active.description || active.subtitle || 'Preparado con ingredientes frescos para que disfrutes una comida deliciosa y balanceada.'}</p>{active.sides && <div className="side-picker"><div><h3>Elige tu acompañante</h3><small>Selecciona una opción para tu plato</small></div>{(active.variants?.length ? active.variants.map(item => item.side) : [active.fixedSide || 'Acompañante del día']).map(side => <button className={`side-option ${selectedSides.includes(side) ? 'chosen' : ''}`} key={side} onClick={() => setSelectedSides([side])}><span className="radio-dot">{selectedSides.includes(side) && <i/>}</span><span>{side}</span>{side === active.fixedSide && <small>Incluido</small>}</button>)}</div>}<div className="detail-action"><div><small>Precio por plato</small><strong>{money(active.price)}</strong></div><button className="primary-button" onClick={() => addProduct(active, selectedSides)}>Agregar al pedido <Plus size={17}/></button></div></div></section></div>}

    {cartOpen && <div className="overlay" onClick={() => { setCartOpen(false); setCheckout(false) }}><section className="cart-sheet" onClick={event => event.stopPropagation()}><div className="sheet-handle"/><div className="cart-heading"><div><span className="eyebrow muted">TU SELECCIÓN</span><h2>{checkout ? 'Confirma tu pedido' : 'Tu pedido'}<span>.</span></h2></div><button className="close-button" onClick={() => { setCartOpen(false); setCheckout(false) }} aria-label="Cerrar"><X size={19}/></button></div>
      {!checkout ? <>{cart.length ? <div className="cart-items">{cart.map((entry, index) => <div className="cart-item" key={`${entry.product.key}-${index}`}><img src={entry.product.image || '/images/product-1.jpg'} alt=""/><div className="cart-item-info"><b>{entry.product.name}</b>{entry.sides.length > 0 && <small>{entry.sides.join(', ')}</small>}<strong>{money(entry.product.price)}</strong></div><button className="remove-item" onClick={() => changeQty(index, -1)} aria-label="Eliminar plato"><X size={15}/></button></div>)}</div> : <div className="empty-cart"><span><ShoppingBag size={29}/></span><h3>Tu pedido está vacío</h3><p>Descubre algo rico en nuestro menú.</p><button className="primary-button" onClick={() => setCartOpen(false)}>Explorar menú <ArrowRight size={16}/></button></div>}{cart.length > 0 && <div className="cart-footer"><div className="total-line"><span>Subtotal <small>({count} platos)</small></span><strong>{money(subtotal)}</strong></div><p>El equipo confirmará disponibilidad y entrega por WhatsApp.</p><button className="primary-button full" onClick={() => setCheckout(true)}>Continuar <ArrowRight size={17}/></button><button className="text-button" onClick={() => setCartOpen(false)}>Seguir eligiendo</button></div>}</> : <div className="checkout-form"><button className="back-link" onClick={() => setCheckout(false)}><ArrowLeft size={15}/> Volver al pedido</button><div className="checkout-summary">{count} {count === 1 ? 'plato' : 'platos'} <b>{money(subtotal)}</b></div><button className={`checkout-location ${deliveryLocation ? 'is-set' : 'needs-location'}`} type="button" onClick={() => setLocationOpen(true)}><span className="checkout-location-icon"><MapPin size={19}/></span><span><small>Dirección de entrega</small><b>{deliveryLocation?.label || 'Añade tu ubicación'}</b><small>{deliveryLocation?.reference || (deliveryLocation ? deliveryLocation.address : 'Elige el punto en el mapa')}</small></span><ChevronRight size={19}/></button><label>Nombre completo<input value={name} onChange={event => setName(event.target.value)} placeholder="¿Cómo te llamas?"/></label><label>Teléfono de contacto<input value={phone} onChange={event => setPhone(event.target.value)} type="tel" placeholder="(809) 000-0000"/></label><label>Nota para tu pedido <small>Opcional</small><textarea value={note} onChange={event => setNote(event.target.value)} placeholder="Preferencias o detalles adicionales" rows={3}/></label><div className="whatsapp-note"><span>◉</span><p>Al continuar, enviaremos tu pedido y la ubicación a Easy Meal por WhatsApp para confirmar los detalles.</p></div><button className="primary-button full" disabled={!name.trim() || !phone.trim() || !deliveryLocation} onClick={sendOrder}>Enviar pedido por WhatsApp <ArrowRight size={17}/></button></div>}</section></div>}
    {locationOpen && <Suspense fallback={<div className="location-loading">Abriendo el mapa…</div>}><LocationPicker initialLocation={deliveryLocation} onClose={() => setLocationOpen(false)} onConfirm={location => { setDeliveryLocation(location); setLocationOpen(false) }}/></Suspense>}
    {toast && <div className="toast"><span><Check size={14}/></span>{toast}</div>}
    <nav className="mobile-nav"><button onClick={() => { setCategory('Todos'); setFavoritesOnly(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }}><span className="nav-selected"><Leaf size={18}/></span>Inicio</button><button onClick={() => document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' })}><Search size={18}/>Menú</button><button onClick={() => { setFavoritesOnly(true); document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' }) }}><Heart size={18}/>Favoritos</button><button onClick={() => setCartOpen(true)}><ShoppingBag size={18}/>{count > 0 && <i/>}Pedido</button></nav>
  </div>
}

export default App
