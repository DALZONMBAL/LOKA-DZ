import { useEffect, useMemo, useState } from 'react'
import { Search, MapPin, Heart, Plus, SlidersHorizontal, ArrowUpRight, Smartphone, Laptop, Sofa, Shirt, Bike, Package, ShieldCheck, Sparkles, House, Send, CircleUserRound, LogOut, MessageCircle, Bookmark, LoaderCircle } from 'lucide-react'
import AuthModal from './components/AuthModal'
import MediaCenter from './components/MediaCenter'
import { supabase, supabaseConfigured } from './lib/supabase'

type Listing = { id:string; title:string; price:string; area:string; category:string; condition:string; image:string; tag?:string; owner_id?:string }
type Conversation = { id:string; last_message:string | null; updated_at:string; listing_id:string | null; buyer_id:string; seller_id:string }
const demoListings: Listing[] = [
  { id:'demo-1', title:'iPhone 12 • 128 Go', price:'650 000 FC', area:'Himbi, Goma', category:'Téléphones', condition:'Très bon état', image:'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=900&q=85', tag:'Exemple' },
  { id:'demo-2', title:'Ordinateur portable HP', price:'420 000 FC', area:'Centre-ville, Goma', category:'Informatique', condition:'Bon état', image:'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=85' },
  { id:'demo-3', title:'Canapé 3 places', price:'280 000 FC', area:'Katindo, Goma', category:'Maison', condition:'Très bon état', image:'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=85' },
  { id:'demo-4', title:'Vélo urbain', price:'160 000 FC', area:'Majengo, Goma', category:'Véhicules', condition:'Bon état', image:'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=900&q=85' },
  { id:'demo-5', title:'Sneakers classiques', price:'45 000 FC', area:'Les Volcans, Goma', category:'Mode', condition:'Comme neuf', image:'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85' },
  { id:'demo-6', title:'Écouteurs sans fil', price:'35 000 FC', area:'Birere, Goma', category:'Téléphones', condition:'Très bon état', image:'https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?auto=format&fit=crop&w=900&q=85' }
]
const categories = [
  {name:'Tout',icon:Package},{name:'Téléphones',icon:Smartphone},{name:'Informatique',icon:Laptop},
  {name:'Maison',icon:Sofa},{name:'Mode',icon:Shirt},{name:'Véhicules',icon:Bike}
]
function App() {
  const [query,setQuery]=useState('')
  const [active,setActive]=useState('Tout')
  const [favorites,setFavorites]=useState<string[]>([])
  const [activeTab,setActiveTab]=useState('Accueil')
  const [authOpen,setAuthOpen]=useState(false)
  const [accountName,setAccountName]=useState('')
  const [userId,setUserId]=useState('')
  const [listings,setListings]=useState<Listing[]>(demoListings)
  const [conversations,setConversations]=useState<Conversation[]>([])
  const [loadingListings,setLoadingListings]=useState(true)
  const [loadingMessages,setLoadingMessages]=useState(false)
  const [dbError,setDbError]=useState('')
  const [notice,setNotice]=useState('')
  const loadListings=async()=>{
    if(!supabase){setListings(demoListings);setLoadingListings(false);return}
    setLoadingListings(true)
    const {data,error}=await supabase.from('loka_listings').select('id,title,price,area,category,condition,image_url,owner_id,tag').eq('status','active').order('created_at',{ascending:false}).limit(60)
    if(error){setDbError('La base LOKA doit être activée : exécute la migration SQL du dépôt.');setListings([])}
    else {setDbError('');setListings((data||[]).map((x:any)=>({id:String(x.id),title:x.title,price:x.price,area:x.area,category:x.category,condition:x.condition,image:x.image_url,owner_id:x.owner_id,tag:x.tag||undefined})))}
    setLoadingListings(false)
  }
  const loadConversations=async(id:string)=>{
    if(!supabase||!id)return
    setLoadingMessages(true)
    const {data,error}=await supabase.from('loka_conversations').select('id,last_message,updated_at,listing_id,buyer_id,seller_id').or(`buyer_id.eq.${id},seller_id.eq.${id}`).order('updated_at',{ascending:false})
    if(error)setNotice('Impossible de charger les messages. Vérifie les règles de sécurité Supabase.')
    else setConversations((data||[]) as Conversation[])
    setLoadingMessages(false)
  }
  useEffect(()=>{
    void loadListings()
    if(!supabase)return
    supabase.auth.getSession().then(({data})=>{
      const user=data.session?.user
      setAccountName(user?.user_metadata?.full_name||'')
      setUserId(user?.id||'')
      if(user?.id)void loadConversations(user.id)
    })
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{
      const user=session?.user
      setAccountName(user?.user_metadata?.full_name||'')
      setUserId(user?.id||'')
      if(user?.id)void loadConversations(user.id)
      else setConversations([])
    })
    return()=>subscription.unsubscribe()
  },[])
  const handleNav=(name:string)=>{
    setActiveTab(name)
    if(name==='Profil'&&!accountName)setAuthOpen(true)
    if(name==='Accueil')window.scrollTo({top:0,behavior:'smooth'})
    if(name==='Explorer'){document.querySelector('.listing-section')?.scrollIntoView({behavior:'smooth'})}
    if(name==='Messages'){if(!accountName)setAuthOpen(true);else void loadConversations(userId)}
    if(name==='Favoris')document.querySelector('.listing-section')?.scrollIntoView({behavior:'smooth'})
  }
  const signOut=async()=>{if(supabase)await supabase.auth.signOut();setAccountName('');setUserId('');setActiveTab('Accueil')}
  const filtered=useMemo(()=>listings.filter(x=>(active==='Tout'||x.category===active)&&(`${x.title} ${x.area} ${x.category}`.toLowerCase().includes(query.toLowerCase()))&&(activeTab!=='Favoris'||favorites.includes(x.id))),[active,query,listings,activeTab,favorites])
  const toggleFavorite=(id:string)=>setFavorites(v=>v.includes(id)?v.filter(x=>x!==id):[...v,id])
  const contactSeller=async(item:Listing)=>{
    if(!accountName||!userId){setAuthOpen(true);return}
    if(!supabase||!item.owner_id){setNotice('La messagerie sera disponible dès qu’une annonce réelle sera publiée.');return}
    if(item.owner_id===userId){setNotice('C’est ta propre annonce.');return}
    const {data,error}=await supabase.from('loka_conversations').upsert({listing_id:item.id,buyer_id:userId,seller_id:item.owner_id},{onConflict:'listing_id,buyer_id,seller_id'}).select('id').single()
    if(error){setNotice('La discussion n’a pas pu être créée. Réessaie.');return}
    setActiveTab('Messages');await loadConversations(userId);setNotice('Discussion créée. Tu peux retrouver le contact dans Messages.')
  }
  const navItems=[{name:'Accueil',label:'Accueil'},{name:'Favoris',label:'Favoris'},{name:'Messages',label:'Messages'},{name:'Explorer',label:'Explorer'},{name:'Profil',label:'Profil'}]
  return <div className="app-shell">
    <header className="site-header">
      <div className="topbar">
        <a className="brand" href="#" aria-label="LOKA DZ accueil"><span className="brand-mark">L</span><span>LOKA <b>DZ</b><small>ACHÈTE. VENDS. TROUVE.</small></span></a>
        <div className="header-actions"><div className="location"><MapPin size={15}/><span>Goma, RDC</span><span className="chevron">⌄</span></div><button className="signin-btn" onClick={()=>accountName?signOut():setAuthOpen(true)}>{accountName?<><LogOut size={15}/> Déconnexion</>:"S'identifier"}</button></div>
      </div>
      <section className="search-wrap" aria-label="Recherche"><div className="searchbox"><Search size={20}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Recherchez une marque, un produit..." aria-label="Rechercher une marque ou un produit"/><button aria-label="Filtres"><SlidersHorizontal size={18}/></button></div></section>
    </header>
    {activeTab==='Profil'&&accountName?<main><MediaCenter userId={userId} onNotice={setNotice} onListingsChanged={()=>void loadListings()}/></main>:activeTab==='Messages'?<main className="messages-page">
      <div className="section-heading"><div><span className="eyebrow muted">ÉCHANGES LOKA</span><h2>Mes messages</h2></div><span className="result-count">{conversations.length} discussion(s)</span></div>
      <p className="messages-intro">Échange directement avec les vendeurs pour poser tes questions et organiser une rencontre.</p>
      {loadingMessages?<div className="loading-state"><LoaderCircle className="spin" size={22}/> Chargement des discussions…</div>:conversations.length?<div className="conversation-list">{conversations.map(c=><article className="conversation-card" key={c.id}><div className="conversation-avatar"><MessageCircle size={20}/></div><div><b>Discussion sur une annonce</b><span>{c.last_message||'Conversation créée — en attente du premier message'}</span></div><time>{new Date(c.updated_at).toLocaleDateString('fr-FR')}</time></article>)}</div>:<div className="empty messages-empty"><MessageCircle size={30}/><b>Aucune discussion pour le moment</b><span>Quand tu contactes un vendeur depuis une annonce, ta discussion apparaîtra ici.</span><button onClick={()=>handleNav('Explorer')}>Explorer les annonces</button></div>}
    </main>:<main>
      <section className="hero"><div className="hero-glow"></div><div className="hero-copy"><span className="eyebrow"><Sparkles size={13}/> LE MARCHÉ PRÈS DE CHEZ TOI</span><h1>La bonne trouvaille<br/><span>est juste à côté.</span></h1><p>Achète et vends facilement des articles d'occasion à Goma. De bonnes affaires, tout près de toi.</p><button className="primary-btn" onClick={()=>accountName?setActiveTab('Profil'):setAuthOpen(true)}><Plus size={17}/> Déposer une annonce</button></div><div className="hero-orb orb-one"></div><div className="hero-orb orb-two"></div><div className="hero-note"><span className="pulse"></span> Des annonces près de toi <b>à Goma</b></div></section>
      <section className="category-section"><div className="section-heading"><div><span className="eyebrow muted">EXPLORER</span><h2>Les catégories</h2></div><button className="text-link" onClick={()=>{setActive('Tout');setActiveTab('Accueil')}}>Tout voir <ArrowUpRight size={15}/></button></div><div className="categories">{categories.map(({name,icon:Icon})=><button key={name} onClick={()=>{setActive(name);setActiveTab('Accueil')}} className={`category ${active===name?'selected':''}`}><span className="category-icon"><Icon size={20}/></span><span>{name}</span></button>)}</div></section>
      <section className="listing-section"><div className="section-heading"><div><span className="eyebrow muted">{activeTab==='Favoris'?'TES SÉLECTIONS':'SÉLECTION LOCALE'}</span><h2>{activeTab==='Favoris'?'Mes favoris':active==='Tout'?'À découvrir près de toi':active}</h2></div><span className="result-count">{filtered.length} annonces</span></div>
        {dbError&&<div className="db-notice">{dbError}</div>}
        <div className="listing-grid">{filtered.map(item=><article className="product-card" key={item.id}><div className="product-image"><img src={item.image} alt={item.title} loading="lazy"/>{item.tag&&<span className="product-tag">{item.tag}</span>}<button className={`favorite ${favorites.includes(item.id)?'liked':''}`} onClick={()=>toggleFavorite(item.id)} aria-label="Ajouter aux favoris"><Heart size={17} fill={favorites.includes(item.id)?'currentColor':'none'}/></button></div><div className="product-info"><span className="product-condition">{item.condition}</span><h3>{item.title}</h3><strong>{item.price}</strong><div className="product-area"><MapPin size={13}/>{item.area}</div><button className="contact-btn" onClick={()=>void contactSeller(item)}><MessageCircle size={15}/> Contacter le vendeur</button></div></article>)}</div>
        {loadingListings&&<div className="loading-state"><LoaderCircle className="spin" size={22}/> Chargement des annonces…</div>}
        {!loadingListings&&filtered.length===0&&<div className="empty"><Search size={25}/><b>{activeTab==='Favoris'?'Aucun favori pour le moment':'Aucune annonce disponible'}</b><span>{activeTab==='Favoris'?'Ajoute des annonces à tes favoris pour les retrouver ici.':'Les nouvelles annonces apparaîtront ici dès leur publication.'}</span><button onClick={()=>{setQuery('');setActive('Tout');setActiveTab('Accueil')}}>Voir toutes les annonces</button></div>}
      </section>
      <section className="trust-strip"><div className="trust-icon"><ShieldCheck size={21}/></div><div><b>Achète avec prudence</b><span>Rencontre le vendeur dans un lieu public et vérifie l'article avant de payer.</span></div><ArrowUpRight size={18}/></section>
    </main>}
    {notice&&<div className="toast-notice" role="status"><span>{notice}</span><button onClick={()=>setNotice('')} aria-label="Fermer">×</button></div>}
    <nav className="floating-nav" aria-label="Navigation principale">{navItems.map(item=><button key={item.name} onClick={()=>handleNav(item.name)} className={activeTab===item.name?'nav-active':''} aria-label={item.label} title={item.label}><span className="nav-icon">
      {item.name==='Accueil'&&<House size={23} strokeWidth={1.8}/>}
      {item.name==='Favoris'&&<Bookmark size={22} strokeWidth={1.8}/>}
      {item.name==='Messages'&&<Send size={23} strokeWidth={2}/>}
      {item.name==='Explorer'&&<Search size={23} strokeWidth={1.8}/>}
      {item.name==='Profil'&&<CircleUserRound size={24} strokeWidth={1.7}/>}
    </span>{item.name==='Messages'&&<i className="notification-dot"/>}</button>)}</nav>
    <footer><span>LOKA DZ</span> · Un projet de Dalzon Entreprise · <a href="./legal.html" style={{color:"inherit",textDecoration:"underline"}}>Confidentialité & informations légales</a></footer>
    {authOpen&&<AuthModal onClose={()=>setAuthOpen(false)} onAuthenticated={name=>setAccountName(name)}/>}
  </div>
}
export default App
