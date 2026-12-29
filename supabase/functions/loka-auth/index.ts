import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

async function digest(value: string) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

// E-mail interne unique : l'adresse réelle reste dans loka_profiles.
async function lokaAuthEmail(phone: string) {
  return `loka-${(await digest(phone)).slice(0, 40)}@auth.loka-dz.invalid`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Méthode non autorisée.' }, 405)

  const url = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  if (!url || !serviceKey || !anonKey) return json({ error: 'Configuration Supabase incomplète.' }, 500)

  const admin = createClient(url, serviceKey, { auth: { persistSession: false } })
  const publicAuth = createClient(url, anonKey, { auth: { persistSession: false } })

  try {
    const body = await req.json()
    const action = String(body.action ?? '')
    const pin = String(body.pin ?? '')
    if (!['register', 'login'].includes(action)) return json({ error: 'Demande invalide.' }, 400)
    if (!/^\\d{6}$/.test(pin)) return json({ error: 'Le PIN doit contenir exactement 6 chiffres.' }, 400)

    if (action === 'register') {
      const fullName = String(body.fullName ?? '').trim()
      const phone = String(body.phone ?? '').replace(/[\\s().-]/g, '')
      const email = String(body.email ?? '').trim().toLowerCase()
      if (fullName.length < 2 || fullName.length > 70) return json({ error: 'Entre un nom valide (2 à 70 caractères).' }, 400)
      if (!/^\\+?[0-9]{8,19}$/.test(phone)) return json({ error: 'Entre un numéro de téléphone valide.' }, 400)
      if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) return json({ error: 'Entre une adresse e-mail valide.' }, 400)

      const [{ data: byPhone, error: phoneError }, { data: byEmail, error: emailError }] = await Promise.all([
        admin.from('loka_profiles').select('id').eq('phone', phone).maybeSingle(),
        admin.from('loka_profiles').select('id').eq('email', email).maybeSingle(),
      ])
      if (phoneError || emailError) return json({ error: 'La table loka_profiles est introuvable. Exécute le SQL LOKA.' }, 500)
      if (byPhone || byEmail) return json({ error: 'Ce téléphone ou cet e-mail est déjà utilisé sur LOKA DZ.' }, 409)

      const authEmail = await lokaAuthEmail(phone)
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email: authEmail,
        password: pin,
        email_confirm: true,
        app_metadata: { app: 'loka' },
        user_metadata: { app: 'loka', full_name: fullName, phone, email },
      })
      if (createError || !created.user) return json({ error: createError?.message || 'Impossible de créer ce compte LOKA DZ.' }, 400)

      // Le trigger SQL crée le profil automatiquement ; aucune insertion en double ici.
      const { data: profile, error: profileError } = await admin
        .from('loka_profiles').select('id').eq('id', created.user.id).maybeSingle()
      if (profileError || !profile) {
        await admin.auth.admin.deleteUser(created.user.id)
        return json({ error: 'Le profil LOKA automatique est absent. Vérifie le trigger SQL.' }, 500)
      }

      const { data: signed, error: signError } = await publicAuth.auth.signInWithPassword({ email: authEmail, password: pin })
      if (signError || !signed.session) return json({ error: 'Compte créé, mais la connexion automatique a échoué. Connecte-toi.' }, 500)
      return json({ access_token: signed.session.access_token, refresh_token: signed.session.refresh_token, user: signed.user })
    }

    const identifier = String(body.identifier ?? '').trim()
    if (!identifier) return json({ error: 'Entre ton e-mail ou ton téléphone LOKA.' }, 400)
    const isEmail = identifier.includes('@')
    const normalized = isEmail ? identifier.toLowerCase() : identifier.replace(/[\\s().-]/g, '')
    const lookup = isEmail
      ? admin.from('loka_profiles').select('id').eq('email', normalized)
      : admin.from('loka_profiles').select('id').eq('phone', normalized)
    const { data: profile, error: lookupError } = await lookup.maybeSingle()
    if (lookupError) return json({ error: 'Impossible de consulter les profils LOKA. Vérifie le SQL.' }, 500)
    if (!profile?.id) return json({ error: 'Identifiants LOKA DZ incorrects.' }, 401)

    const { data: authRecord, error: userError } = await admin.auth.admin.getUserById(profile.id)
    const authEmail = authRecord?.user?.email
    if (userError || !authEmail || authRecord.user.app_metadata?.app !== 'loka') {
      return json({ error: 'Identifiants LOKA DZ incorrects.' }, 401)
    }
    const { data: signed, error: signError } = await publicAuth.auth.signInWithPassword({ email: authEmail, password: pin })
    if (signError || !signed.session) return json({ error: 'Identifiants LOKA DZ incorrects.' }, 401)
    return json({ access_token: signed.session.access_token, refresh_token: signed.session.refresh_token, user: signed.user })
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Erreur serveur.' }, 500)
  }
})
