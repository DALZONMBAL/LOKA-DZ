import { FormEvent, useState } from 'react'
import { X, ShieldCheck, Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { supabase, supabaseConfigured } from '../lib/supabase'

type Props = { onClose: () => void; onAuthenticated: (name: string) => void }
type AuthResponse = { access_token?: string; refresh_token?: string; user?: { user_metadata?: { full_name?: string } }; error?: string }

export default function AuthModal({ onClose, onAuthenticated }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [identifier, setIdentifier] = useState('')
  const [pin, setPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [showPin, setShowPin] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (!supabase || !supabaseConfigured) {
      setError('La connexion à Supabase doit être configurée avant de créer un compte.')
      return
    }
    if (!/^\d{6}$/.test(pin)) {
      setError('Ton PIN doit contenir exactement 6 chiffres.')
      return
    }
    if (mode === 'register' && pin !== confirmPin) {
      setError('Les deux PIN ne correspondent pas.')
      return
    }
    setLoading(true)
    try {
      const { data, error: invokeError } = await supabase.functions.invoke<AuthResponse>('loka-auth', {
        body: mode === 'register'
          ? { action: 'register', fullName, phone, email, pin }
          : { action: 'login', identifier, pin },
      })
      if (invokeError) throw new Error('Service d’authentification indisponible. Vérifie que la fonction serveur « loka-auth » est déployée.')
      if (data?.error) throw new Error(data.error)
      if (!data?.access_token || !data?.refresh_token) {
        setSuccess('Compte créé. Tu peux maintenant te connecter avec ton e-mail et ton PIN.')
        setMode('login')
        setIdentifier(email)
        setPin('')
        setConfirmPin('')
        return
      }
      const { error: sessionError } = await supabase.auth.setSession({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
      })
      if (sessionError) throw sessionError
      onAuthenticated(data.user?.user_metadata?.full_name || fullName || 'Mon compte')
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue.')
    } finally {
      setLoading(false)
    }
  }

  return <div className="auth-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
    <section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
      <button className="auth-close" onClick={onClose} aria-label="Fermer"><X size={20}/></button>
      <div className="auth-brand-mark">L</div>
      <span className="auth-kicker">BIENVENUE SUR LOKA DZ</span>
      <h2 id="auth-title">{mode === 'login' ? 'Heureux de te revoir.' : 'Créer ton compte.'}</h2>
      <p className="auth-intro">{mode === 'login' ? 'Connecte-toi pour retrouver tes annonces et tes échanges.' : 'Rejoins le marché local de Goma en quelques étapes.'}</p>
      <div className="auth-tabs">
        <button type="button" className={mode === 'login' ? 'chosen' : ''} onClick={() => { setMode('login'); setError(''); setSuccess('') }}>Connexion</button>
        <button type="button" className={mode === 'register' ? 'chosen' : ''} onClick={() => { setMode('register'); setError(''); setSuccess('') }}>Inscription</button>
      </div>
      <form onSubmit={submit}>
        {mode === 'register' ? <>
          <label>Nom complet<input required minLength={2} maxLength={70} autoComplete="name" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Ton nom et prénom"/></label>
          <label>Numéro de téléphone<input required type="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+243..."/></label>
          <label>Adresse e-mail<input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="exemple@email.com"/></label>
        </> : <label>Téléphone ou adresse e-mail<input required autoComplete="username" value={identifier} onChange={e => setIdentifier(e.target.value)} placeholder="Téléphone ou e-mail"/></label>}
        <label>PIN secret à 6 chiffres
          <span className="pin-field"><input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} type={showPin ? 'text' : 'password'} value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0,6))} placeholder="••••••"/><button type="button" onClick={() => setShowPin(v => !v)} aria-label={showPin ? 'Masquer le PIN' : 'Afficher le PIN'}>{showPin ? <EyeOff size={18}/> : <Eye size={18}/>}</button></span>
        </label>
        {mode === 'register' && <label>Confirmer le PIN<input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="new-password" type={showPin ? 'text' : 'password'} value={confirmPin} onChange={e => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0,6))} placeholder="Répète ton PIN"/></label>}
        {error && <div className="auth-message error">{error}</div>}
        {success && <div className="auth-message success">{success}</div>}
        <button className="auth-submit" type="submit" disabled={loading}>{loading ? <><LoaderCircle className="spin" size={18}/> Patiente...</> : mode === 'login' ? 'Se connecter' : 'Créer mon compte'}</button>
      </form>
      <div className="auth-security"><ShieldCheck size={16}/><span>Aucun code SMS ou e-mail n'est envoyé. Ton PIN est protégé par le service d'authentification.</span></div>
      <p className="auth-legal">Sans vérification du téléphone ou de l'e-mail, garde tes coordonnées exactes et protège ton PIN.</p>
    </section>
  </div>
}
