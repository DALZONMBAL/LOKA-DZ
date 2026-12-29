import { useMemo, useState } from 'react'
import { Search, MapPin, Heart, Plus, SlidersHorizontal, ArrowUpRight, Smartphone, Laptop, Sofa, Shirt, Bike, Package, ShieldCheck, MessageCircle, Sparkles, Menu } from 'lucide-react'

type Listing = { id:number; title:string; price:string; area:string; category:string; condition:string; image:string; tag?:string }
const listings: Listing[] = [
  { id:1, title:'iPhone 12 • 128 Go', price:'650 000 FC', area:'Himbi, Goma', category:'Téléphones', condition:'Très bon état', image:'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=900&q=85', tag:'Bon plan' },
  { id:2, title:'Ordinateur portable HP', price:'420 000 FC', area:'Centre-ville, Goma', category:'Informatique', condition:'Bon état', image:'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=85' },
  { id:3, title:'Canapé 3 places', price:'280 000 FC', area:'Katindo, Goma', category:'Maison', condition:'Très bon état', image:'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=85' },
  { id:4, title:'Vélo urbain', price:'160 000 FC', area:'Majengo, Goma', category:'Véhicules', condition:'Bon état', image:'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=900&q=85' },
  { id:5, title:'Sneakers classiques', price:'45 000 FC', area:'Les Volcans, Goma', category:'Mode', condition:'Comme neuf', image:'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85' },
  { id:6, title:'Écouteurs sans fil', price:'35 000 FC', area:'Birere, Goma', category:'Téléphones', condition:'Très bon état', image:'https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?auto=format&fit=crop&w=900&q=85' }
]
const categories = [
  {name:'Tout',icon:Package},{name:'Téléphones',icon:Smartphone},{name:'Informatique',icon:Laptop},
  {name:'Maison',icon:Sofa},{name:'Mode',icon:Shirt},{name:'Véhicules',icon:Bike}
]
function App() {
  const [query,setQuery]=useState('')
  const [active,setActive]=useState('Tout')
  const [favorites,setFavorites]=useState<number[]>([])
  const [activeTab,setActiveTab]=useState('Accueil')
  const filtered=useMemo(()=>listings.filter(x=>(active==='Tout'||x.category===active)&&(`${x.title} ${x.area} ${x.category}`.toLowerCase().includes(query.toLowerCase()))),[active,query])
  const toggleFavorite=(id:number)=>setFavorites(v=>v.includes(id)?v.filter(x=>x!==id):[...v,id])
  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-mark">L</span><span>LOKA <b>DZ</b><small>ACHÈTE. VENDS. TROUVE.</small></span></a>
      <div className="location"><MapPin size={15}/><span>Goma, RDC</span><span className="chevron">⌄</span></div>
      <button className="avatar" aria-label="Ouvrir le profil"><Menu size={19}/></button>
    </header>
    <main>
      <section className="hero">
        <div className="hero-glow"></div>
        <div className="hero-copy"><span className="eyebrow"><Sparkles size={13}/> LE MARCHÉ PRÈS DE CHEZ TOI</span>
          <h1>La bonne trouvaille<br/><span>est juste à côté.</span></h1>
          <p>Achète et vends facilement des articles d'occasion à Goma. De bonnes affaires, tout près de toi.</p>
          <button className="primary-btn" onClick={()=>setActiveTab('Publier')}><Plus size={17}/> Déposer une annonce</button>
        </div>
        <div className="hero-orb orb-one"></div><div className="hero-orb orb-two"></div>
        <div className="hero-note"><span className="pulse"></span> Des annonces près de toi <b>à Goma</b></div>
      </section>
      <section className="search-wrap">
        <div className="searchbox"><Search size={20}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Que recherchez-vous aujourd'hui ?"/><button aria-label="Filtres"><SlidersHorizontal size={18}/></button></div>
      </section>
      <section className="category-section">
        <div className="section-heading"><div><span className="eyebrow muted">EXPLORER</span><h2>Les catégories</h2></div><button className="text-link" onClick={()=>setActive('Tout')}>Tout voir <ArrowUpRight size={15}/></button></div>
        <div className="categories">{categories.map(({name,icon:Icon})=><button key={name} onClick={()=>setActive(name)} className={`category ${active===name?'selected':''}`}><span className="category-icon"><Icon size={20}/></span><span>{name}</span></button>)}</div>
      </section>
      <section className="listing-section">
        <div className="section-heading"><div><span className="eyebrow muted">SÉLECTION LOCALE</span><h2>{active==='Tout'?'À découvrir près de toi':active}</h2></div><span className="result-count">{filtered.length} annonces</span></div>
        <div className="listing-grid">{filtered.map(item=><article className="product-card" key={item.id}>
          <div className="product-image"><img src={item.image} alt={item.title} loading="lazy"/>{item.tag&&<span className="product-tag">{item.tag}</span>}<button className={`favorite ${favorites.includes(item.id)?'liked':''}`} onClick={()=>toggleFavorite(item.id)} aria-label="Ajouter aux favoris"><Heart size={17} fill={favorites.includes(item.id)?'currentColor':'none'}/></button></div>
          <div className="product-info"><span className="product-condition">{item.condition}</span><h3>{item.title}</h3><strong>{item.price}</strong><div className="product-area"><MapPin size={13}/>{item.area}</div></div>
        </article>)}</div>
        {filtered.length===0&&<div className="empty"><Search size={25}/><b>Aucun résultat pour le moment</b><span>Essaie un autre mot ou une autre catégorie.</span><button onClick={()=>{setQuery('');setActive('Tout')}}>Réinitialiser</button></div>}
      </section>
      <section className="trust-strip"><div className="trust-icon"><ShieldCheck size={21}/></div><div><b>Achète avec prudence</b><span>Rencontre le vendeur dans un lieu public et vérifie l'article avant de payer.</span></div><ArrowUpRight size={18}/></section>
    </main>
    <nav className="bottom-nav">{[{name:'Accueil',icon:Package},{name:'Explorer',icon:Search},{name:'Publier',icon:Plus},{name:'Messages',icon:MessageCircle},{name:'Profil',icon:Menu}].map(({name,icon:Icon})=><button key={name} onClick={()=>setActiveTab(name)} className={activeTab===name?'current':''}><span className={name==='Publier'?'publish-icon':''}><Icon size={20}/></span><small>{name}</small></button>)}</nav>
    <footer><span>LOKA DZ</span> · Un projet de Dalzon Entreprise</footer>
  </div>
}
export default App