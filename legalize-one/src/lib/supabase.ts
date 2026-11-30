import type { SupabaseClient } from '@supabase/supabase-js'
import { integrations } from '@/config/site'
import { isDemoMode } from '@/demo/mode'
import { isBackendEnabled } from './backend'

let clientPromise: Promise<SupabaseClient> | null = null

/**
 * Cliente Supabase carregado sob demanda (chunk separado): quem não usa o backend
 * não baixa a biblioteca. Retorna `null` quando o backend não está configurado.
 */
export function getSupabase(): Promise<SupabaseClient> | null {
  if (isDemoMode()) {
    // Demonstração: mesmo app, "banco" fictício no navegador (src/demo). Nunca toca no Supabase real.
    clientPromise ??= Promise.all([import('@supabase/supabase-js'), import('@/demo/server')]).then(
      ([{ createClient }, demo]) => {
        const session = JSON.stringify(demo.demoSession())
        const memory = new Map<string, string>([['sb-demo-auth-token', session]])
        return createClient(demo.DEMO_URL, 'demo', {
          global: { fetch: demo.demoFetch },
          auth: {
            storageKey: 'sb-demo-auth-token',
            storage: {
              getItem: (k: string) => memory.get(k) ?? null,
              setItem: (k: string, v: string) => void memory.set(k, v),
              removeItem: (k: string) => void memory.delete(k),
            },
            persistSession: true,
            autoRefreshToken: false,
            detectSessionInUrl: false,
          },
        })
      },
    )
    return clientPromise
  }
  if (!isBackendEnabled()) return null
  clientPromise ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(integrations.supabase.url, integrations.supabase.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    }),
  )
  return clientPromise
}

/** Versão que exige o backend (para fluxos que só existem com ele, ex.: painel). */
export async function requireSupabase(): Promise<SupabaseClient> {
  const client = getSupabase()
  if (!client) throw new Error('backend_not_configured')
  return client
}
