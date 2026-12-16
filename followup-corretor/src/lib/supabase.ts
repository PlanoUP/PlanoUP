import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

/** Mesmo banco do Impulsigo, com a chave publicável. Quem pode ver o quê é decidido no banco (RLS). */
export const supabase: SupabaseClient | null =
  url && key ? createClient(url, key, { auth: { persistSession: true, storageKey: 'followup-corretor-auth' } }) : null

export function requireSupabase(): SupabaseClient {
  if (!supabase) throw new AppError('O app está sem conexão configurada com o banco.')
  return supabase
}

export function storageUrl(path: string, bucket = 'property-media'): string {
  if (!path) return ''
  if (/^https?:\/\//.test(path)) return path
  return `${(url ?? '').replace(/\/+$/, '')}/storage/v1/object/public/${bucket}/${path.replace(/^\/+/, '')}`
}

export function storagePrefix(bucket = 'property-media'): string {
  return `${(url ?? '').replace(/\/+$/, '')}/storage/v1/object/public/${bucket}/`
}

/** Erro já com a mensagem para o corretor ler. */
export class AppError extends Error {}

const MESSAGES: [RegExp, string][] = [
  [/plan_limit_reached:max_properties/, 'Você chegou ao limite de imóveis do seu plano. Marque como vendido ou apague algum para cadastrar outro.'],
  [/plan_limit_reached|max_photos/, 'Este imóvel chegou ao limite de fotos.'],
  [/leads_phone_check|phone/, 'Confira o WhatsApp: use DDD e número, só com números.'],
  [/row-level security|permission denied|42501|not accessible/, 'Sua conta não tem permissão para isso.'],
  [/Failed to fetch|NetworkError|network/i, 'Sem internet no momento. Confira a conexão e tente de novo.'],
  [/JWT|session|refresh token/i, 'Sua sessão expirou. Entre de novo.'],
]
export function fail(error: { message?: string; code?: string } | unknown): never {
  const msg = String((error as { message?: string })?.message ?? error)
  for (const [re, text] of MESSAGES) if (re.test(msg)) throw new AppError(text)
  throw new AppError('Não deu certo agora. Tente de novo em instantes.')
}
