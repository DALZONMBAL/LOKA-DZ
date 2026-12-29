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

// A private internal email prevents TESTE and LOKA from sharing email identities.
async function lokaAuthEmail(phone: string) {
  return `loka-${(await digest(phone)).slice(0, 40)}@auth.loka-dz.invalid`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Méthode non autorisée.' }, 405)

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })
  const publicAuth = createClient(supabaseUrl, anonKey, { auth: { persistSession: false } })

  try {
    const body = await req.json()
    const action = String(body.action ?? '')
    const pin = String(body.pin ?? '')
    const identifier = String(body.identifier ?? (action === 'register' ? body.email ?? body.phone ?? '' : '')).trim()
    const forwarded = req.headers.get('x-forwarded-for')?.split(',').map(v => v.trim()).filter(Boolean)
    const ip = req.headers.get('cf-connecting-ip') ?? forwarded?.[forwarded.length - 1] ?? 'unknown'

    if (!/^\d{6}$/.test(pin)) return json({ error: 'Le PIN doit contenir exactement 6 chiffres.' }, 400)
    if (!['register', 'login'].includes(action)) return json({ error: 'Demande invalide.' }, 400)

    const identifierHash = await digest(action + ':' + identifier.toLowerCase())
    const ipHash = await digest(ip)
    const since = new Date(Date.now() - 15 * 60 * 1000).toISOString()
    const [{ count: byIdentifier }, { count: byIp }] = await Promise.all([
      admin.from('auth_attempts').select('*', { count: 'exact', head: true }).eq('identifier_hash', identifierHash).gte('created_at', since),
      admin.from('auth_attempts').select('*', { count: 'exact', head: true }).eq('ip_hash', ipHash).gte('created_at', since),
    ])
    if ((byIdentifier ?? 0) >= 6 || (byIp ?? 0) >= 20) return json({ error: 'Trop de tentatives. Réessaie dans 15 minutes.' }, 429)
    await admin.from('auth_attempts').insert({ identifier_hash: identifierHash, ip_hash: ipHash })

    if (action === 'register') {
      const fullName = String(body.fullName ?? '').trim()
      const phone = String(body.phone ?? '').replace(/[\s().-]/g, '')
      const email = String(body.email ?? '').trim().toLowerCase()
      if (fullName.length < 2 || fullName.length > 70) return json({ error: 'Entre un nom valide (2 à 70 caractères).' }, 400)
      if (!/^\+?[0-9]{8,19}$/.test(phone)) return json({ error: 'Entre un numéro de téléphone valide avec indicatif si nécessaire.' }, 400)
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'Entre une adresse e-mail valide.' }, 400)

      const [{ data: existingPhone }, { data: existingEmail }] = await Promise.all([
        admin.from('profiles').select('id').eq('phone', phone).maybeSingle(),
        admin.from('profiles').select('id').eq('email', email).maybeSingle(),
      ])
      if (existingPhone || existingEmail) return json({ error: 'Ce téléphone ou cet e-mail est déjà utilisé sur LOKA DZ.' }, 409)

      const authEmail = await lokaAuthEmail(phone)
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email: authEmail,
        password: pin,
        email_confirm: true,
        app_metadata: { app: 'loka' },
        user_metadata: { app: 'loka', full_name: fullName, phone },
      })
      if (createError || !created.user) return json({ error: 'Impossible de créer ce compte LOKA DZ. Réessaie plus tard.' }, 400)

      const { error: profileError } = await admin.from('profiles').insert({ id: created.user.id, full_name: fullName, phone, email })
      if (profileError) {
        await admin.auth.admin.deleteUser(created.user.id)
        return json({ error: 'Le compte LOKA DZ n’a pas pu être finalisé. Vérifie les coordonnées saisies.' }, 409)
      }
      const { data: signed, error: signError } = await publicAuth.auth.signInWithPassword({ email: authEmail, password: pin })
      if (signError || !signed.session) return json({ error: 'Compte créé. Connecte-toi avec ton téléphone ou ton e-mail et ton PIN.' })
      return json({ access_token: signed.session.access_token, refresh_token: signed.session.refresh_token, user: signed.user })
    }

    if (!identifier) return json({ error: 'Entre ton téléphone ou ton e-mail.' }, 400)
    const lookup = identifier.includes('@')
      ? admin.from('profiles').select('id').eq('email', identifier.toLowerCase()).maybeSingle()
      : admin.from('profiles').select('id').eq('phone', identifier.replace(/[\s().-]/g, '')).maybeSingle()
    const { data: profile } = await lookup
    if (!profile?.id) return json({ error: 'Identifiants LOKA DZ incorrects.' }, 401)

    const { data: authRecord, error: userError } = await admin.auth.admin.getUserById(profile.id)
    const authEmail = authRecord?.user?.email
    if (userError || !authEmail || authRecord.user.app_metadata?.app !== 'loka') return json({ error: 'Identifiants LOKA DZ incorrects.' }, 401)
    const { data: signed, error: signError } = await publicAuth.auth.signInWithPassword({ email: authEmail, password: pin })
    if (signError || !signed.session) return json({ error: 'Identifiants LOKA DZ incorrects.' }, 401)
    return json({ access_token: signed.session.access_token, refresh_token: signed.session.refresh_token, user: signed.user })
  } catch {
    return json({ error: 'Une erreur est survenue. Réessaie plus tard.' }, 500)
  }
})
