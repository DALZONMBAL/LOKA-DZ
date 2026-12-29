import { createClient } from '@supabase/supabase-js'

// LOKA DZ uses the same Supabase project as TESTE, but keeps its own
// tables and server-verified app metadata. This publishable key is safe
// for browser use; never put a service_role key in frontend code.
const url = 'https://dswomwtdeuuhojchyykd.supabase.co'
const anonKey = 'sb_publishable_6jAEkzvYz-zvFBeDYn0R8Q_-2kFU9Nc'

export const supabaseConfigured = true
export const supabase = createClient(url, anonKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
})
