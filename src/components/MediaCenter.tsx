import { useEffect, useState, FormEvent } from 'react'
import { Camera, ImagePlus, LoaderCircle, PlusCircle, UserRound } from 'lucide-react'
import { supabase } from '../lib/supabase'

type Props = { userId: string; onNotice: (message: string) => void; onListingsChanged: () => void }
const categories = ['Téléphones','Informatique','Maison','Mode','Véhicules','Autres']

export default function MediaCenter({ userId, onNotice, onListingsChanged }: Props) {
  const [profile, setProfile] = useState<{full_name:string;phone:string;avatar_url:string|null}|null>(null)
  const [avatar, setAvatar] = useState<File|null>(null)
  const [title,setTitle]=useState('')
  const [description,setDescription]=useState('')
  const [price,setPrice]=useState('')
  const [area,setArea]=useState('')
  const [category,setCategory]=useState(categories[0])
  const [condition,setCondition]=useState('Bon état')
  const [photos,setPhotos]=useState<File[]>([])
  const [saving,setSaving]=useState(false)
  const [loading,setLoading]=useState(true)

  useEffect(()=>{ let alive=true; (async()=>{
    if(!supabase||!userId){setLoading(false);return}
    const {data,error}=await supabase.from('loka_profiles').select('full_name,phone,avatar_url').eq('id',userId).maybeSingle()
    if(alive){if(error)onNotice('Erreur profil LOKA : '+error.message);else if(!data)onNotice('Profil introuvable pour ce compte. Vérifie le déclencheur SQL loka_create_profile_after_signup.');else setProfile(data);setLoading(false)}
  })();return()=>{alive=false}},[userId])

  const uploadAvatar=async()=>{
    if(!supabase||!userId||!avatar)return
    if(!avatar.type.startsWith('image/')||avatar.size>5*1024*1024){onNotice('Choisis une image de 5 Mo maximum.');return}
    setSaving(true)
    const ext=avatar.name.split('.').pop()?.toLowerCase()||'jpg'
    const path=userId+'/'+crypto.randomUUID()+'.'+ext
    const {error:uploadError}=await supabase.storage.from('loka-avatars').upload(path,avatar,{upsert:false,contentType:avatar.type})
    if(uploadError){onNotice('Envoi de la photo impossible. Vérifie le bucket loka-avatars.');setSaving(false);return}
    const {data}=supabase.storage.from('loka-avatars').getPublicUrl(path)
    const {error:updateError}=await supabase.from('loka_profiles').update({avatar_url:data.publicUrl}).eq('id',userId)
    if(updateError){onNotice('Photo envoyée, mais le profil n’a pas pu être actualisé.');setSaving(false);return}
    setProfile(p=>p?{...p,avatar_url:data.publicUrl}:p);setAvatar(null);onNotice('Photo de profil mise à jour.');setSaving(false)
  }

  const publish=async(e:FormEvent)=>{
    e.preventDefault()
    if(!supabase||!userId)return
    if(photos.length<1||photos.length>5){onNotice('Ajoute entre 1 et 5 photos du produit.');return}
    if(photos.some(f=>!f.type.startsWith('image/')||f.size>5*1024*1024)){onNotice('Chaque photo doit être une image de 5 Mo maximum.');return}
    setSaving(true)
    const listingId=crypto.randomUUID()
    const urls:string[]=[]
    for(const file of photos){
      const ext=file.name.split('.').pop()?.toLowerCase()||'jpg'
      const path=userId+'/'+listingId+'/'+crypto.randomUUID()+'.'+ext
      const {error}=await supabase.storage.from('loka-listing-images').upload(path,file,{contentType:file.type,upsert:false})
      if(error){onNotice('Une photo du produit n’a pas pu être envoyée.');setSaving(false);return}
      urls.push(supabase.storage.from('loka-listing-images').getPublicUrl(path).data.publicUrl)
    }
    const {error}=await supabase.from('loka_listings').insert({id:listingId,owner_id:userId,title:title.trim(),description:description.trim(),price:price.trim(),area:area.trim(),category,condition,image_url:urls[0],image_urls:urls,status:'active'})
    if(error){onNotice('Annonce non publiée. Vérifie la migration SQL des images et réessaie.');setSaving(false);return}
    setTitle('');setDescription('');setPrice('');setArea('');setPhotos([]);onListingsChanged();onNotice('Annonce publiée avec ses photos.');setSaving(false)
  }

  if(loading)return <div className="loading-state"><LoaderCircle className="spin"/> Chargement du profil…</div>
  return <section className="media-center">
    <div className="section-heading"><div><span className="eyebrow muted">ESPACE PERSONNEL</span><h2>Mon profil vendeur</h2></div></div>
    <div className="profile-media-card">
      <div className="profile-avatar">{profile?.avatar_url?<img src={profile.avatar_url} alt="Photo de profil"/>:<UserRound size={32}/>}</div>
      <div className="profile-details"><b>{profile?.full_name||'Mon compte LOKA'}</b><span>{profile?.phone||'Compte LOKA'}</span><small>La photo de profil est disponible après la création du compte et la connexion.</small></div>
    </div>
    <div className="media-panel">
      <h3><Camera size={18}/> Photo de profil</h3>
      <p>Choisis une photo pour aider les acheteurs à reconnaître ton profil vendeur.</p>
      <label className="file-picker"> <ImagePlus size={17}/> {avatar?avatar.name:'Choisir une photo'} <input type="file" accept="image/*" onChange={e=>setAvatar(e.target.files?.[0]||null)}/></label>
      <button className="media-submit" disabled={!avatar||saving} onClick={()=>void uploadAvatar()}>{saving?<LoaderCircle className="spin" size={17}/>:<Camera size={17}/>} Enregistrer la photo</button>
    </div>
    <div className="media-panel">
      <h3><PlusCircle size={18}/> Publier un produit</h3>
      <p>Ajoute des photos réelles de ton article. Jusqu’à cinq images par annonce.</p>
      <form className="listing-form" onSubmit={publish}>
        <label>Nom du produit<input required minLength={3} maxLength={100} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Ex. Téléphone Samsung"/></label>
        <label>Description<textarea maxLength={2000} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Décris l'article, son état et ses caractéristiques"/></label>
        <div className="form-two"><label>Prix<input required value={price} onChange={e=>setPrice(e.target.value)} placeholder="Ex. 150 000 FC"/></label><label>Quartier<input required value={area} onChange={e=>setArea(e.target.value)} placeholder="Ex. Himbi, Goma"/></label></div>
        <div className="form-two"><label>Catégorie<select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label>État<select value={condition} onChange={e=>setCondition(e.target.value)}><option>Neuf</option><option>Comme neuf</option><option>Très bon état</option><option>Bon état</option><option>À réparer</option></select></label></div>
        <label className="file-picker"><ImagePlus size={17}/> {photos.length?photos.length+' photo(s) sélectionnée(s)':'Ajouter les photos du produit'}<input type="file" accept="image/*" multiple onChange={e=>setPhotos(Array.from(e.target.files||[]).slice(0,5))}/></label>
        <button className="media-submit" type="submit" disabled={saving}>{saving?<LoaderCircle className="spin" size={17}/>:<PlusCircle size={17}/>} Publier l’annonce</button>
      </form>
    </div>
  </section>
}
