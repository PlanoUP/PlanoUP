import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

/** Mesmo banco da Impulsigo, com a chave publicável (as regras de acesso ficam no banco). */
export const supabase: SupabaseClient | null =
  url && key ? createClient(url, key, { auth: { persistSession: true, storageKey: 'legalize-site-auth' } }) : null

export function requireSupabase(): SupabaseClient {
  if (!supabase) throw new Error('Site sem conexão configurada com o banco.')
  return supabase
}

export function storageUrl(path: string, bucket = 'property-media'): string {
  if (!path) return ''
  if (/^https?:\/\//.test(path)) return path
  return `${(url ?? '').replace(/\/+$/, '')}/storage/v1/object/public/${bucket}/${path.replace(/^\/+/, '')}`
}
