import { FormEvent, useState } from 'react'
import { X, ShieldCheck, Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'

type Props = { onClose: () => void; onAuthenticated: (name: string) => void }

export default function AuthModal({ onClose, onAuthenticated }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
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
    if (!/^\\d{6}$/.test(pin)) {
      setError('Ton PIN doit contenir exactement 6 chiffres.')
      return
    }
    if (mode === 'register') {
      if (pin !== confirmPin) {
        setError('Les deux PIN ne correspondent pas.')
        return
      }
      if (!/^\\+?[0-9\\s().-]{8,22}$/.test(phone.trim())) {
        setError('Entre un numéro de téléphone valide avec indicatif si nécessaire.')
        return
      }
    }
    setLoading(true)
    try {
      if (mode === 'register') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password: pin,
          options: {
            data: { app: 'loka', full_name: fullName.trim(), phone: phone.trim() },
          },
        })
        if (signUpError) throw signUpError
        if (data.session) {
          onAuthenticated(data.user?.user_metadata?.full_name || fullName.trim())
          onClose()
        } else {
          setSuccess('Compte créé. Vérifie ta boîte e-mail pour confirmer ton adresse, puis connecte-toi.')
          setMode('login')
          setPin('')
          setConfirmPin('')
        }
      } else {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password: pin,
        })
        if (signInError) throw signInError
        onAuthenticated(data.user?.user_metadata?.full_name || 'Mon compte')
        onClose()
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Une erreur est survenue.'
      setError(message.includes('Invalid login credentials')
        ? 'E-mail ou PIN incorrect.'
        : message.includes('User already registered')
          ? 'Cette adresse e-mail possède déjà un compte.'
          : message)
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
        {mode === 'register' && <>
          <label>Nom complet<input required minLength={2} maxLength={70} autoComplete="name" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Ton nom et prénom"/></label>
          <label>Numéro de téléphone<input required type="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+243..."/></label>
        </>}
        <label>Adresse e-mail<input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="exemple@email.com"/></label>
        <label>PIN secret à 6 chiffres
          <span className="pin-field"><input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} type={showPin ? 'text' : 'password'} value={pin} onChange={e => setPin(e.target.value.replace(/\\D/g, '').slice(0,6))} placeholder="••••••"/><button type="button" onClick={() => setShowPin(v => !v)} aria-label={showPin ? 'Masquer le PIN' : 'Afficher le PIN'}>{showPin ? <EyeOff size={18}/> : <Eye size={18}/>}</button></span>
        </label>
        {mode === 'register' && <label>Confirmer le PIN<input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="new-password" type={showPin ? 'text' : 'password'} value={confirmPin} onChange={e => setConfirmPin(e.target.value.replace(/\\D/g, '').slice(0,6))} placeholder="Répète ton PIN"/></label>}
        {error && <div className="auth-message error">{error}</div>}
        {success && <div className="auth-message success">{success}</div>}
        <button className="auth-submit" type="submit" disabled={loading}>{loading ? <><LoaderCircle className="spin" size={18}/> Patiente...</> : mode === 'login' ? 'Se connecter' : 'Créer mon compte'}</button>
      </form>
      <div className="auth-security"><ShieldCheck size={16}/><span>Connexion directe et sécurisée par Supabase Auth. Ton PIN n'est jamais enregistré dans le profil.</span></div>
      <p className="auth-legal">Utilise une adresse e-mail à laquelle tu as accès et protège ton PIN.</p>
    </section>
  </div>
}
