import { requireSupabase } from '@/lib/supabase'
import { suggestSlug } from '@/dashboard/platformApi'

/** Cadastro e criação de conta (migration 0018: `create_account`). Nada aqui cobra. */

export const PLAN_KEY = 'impulsigo:plano'

export interface PublicPlan {
  code: string
  public_name: string | null
  name: string
  setup_fee: number | null
  monthly_fee: number | null
}

export async function listSellablePlans(): Promise<PublicPlan[]> {
  const supabase = await requireSupabase()
  const { data, error } = await supabase
    .from('plans')
    .select('code, name, public_name, setup_fee, monthly_fee')
    .eq('active', true)
    .eq('audience', 'solo')
    .order('position')
  if (error) return []
  return (data ?? []).map((p) => ({ ...p, setup_fee: p.setup_fee === null ? null : Number(p.setup_fee), monthly_fee: p.monthly_fee === null ? null : Number(p.monthly_fee) })) as PublicPlan[]
}

export type Segment = 'corretor' | 'imobiliaria' | 'outro'
export type Goal = 'organizar_leads' | 'vender_mais' | 'presenca_digital' | 'atendimento_whatsapp' | 'outro'

export const SEGMENT_LABELS: Record<Segment, string> = { corretor: 'Corretor de imóveis', imobiliaria: 'Imobiliária', outro: 'Outro segmento' }
export const GOAL_LABELS: Record<Goal, string> = {
  organizar_leads: 'Organizar meus clientes e negociações',
  vender_mais: 'Vender mais imóveis',
  presenca_digital: 'Ter presença digital profissional',
  atendimento_whatsapp: 'Melhorar o atendimento no WhatsApp',
  outro: 'Outro',
}

export interface AccountInput {
  name: string
  company: string
  segment: Segment
  whatsapp: string
  accent: string
  goal: Goal | ''
  plan: string
  creci: string
}

const MESSAGES: [RegExp, string][] = [
  [/already has an account/, 'Seu acesso já está ligado a uma conta. Atualize a página.'],
  [/invalid_plan/, 'Escolha um dos planos disponíveis.'],
  [/invalid name/, 'Informe seu nome profissional (2 a 120 letras).'],
  [/invalid whatsapp/, 'WhatsApp inválido: use DDD + número.'],
  [/function .*create_account|does not exist|PGRST202/, 'O cadastro pelo site ainda não foi liberado. Fale com a Impulsigo pelo WhatsApp.'],
]

/** Cria a conta (aguardando aprovação). Tenta endereços alternativos se o nome já estiver em uso. */
export async function createAccount(input: AccountInput): Promise<string> {
  const supabase = await requireSupabase()
  const base = suggestSlug(input.name).slice(0, 40) || 'conta'
  const candidates = [base, ...Array.from({ length: 6 }, (_, i) => `${base}-${i + 2}`)]
  for (const slug of candidates.filter((s) => s.length >= 3)) {
    const { data, error } = await supabase.rpc('create_account', {
      p_name: input.name.trim(),
      p_slug: slug,
      p_plan: input.plan,
      p_whatsapp: input.whatsapp || null,
      p_company: input.company.trim() || null,
      p_segment: input.segment,
      p_goal: input.goal || null,
      p_creci: input.creci.trim() || null,
      p_accent: input.accent || null,
    })
    if (!error) return data as string
    if (/slug already taken|invalid slug/.test(error.message)) continue
    const known = MESSAGES.find(([re]) => re.test(`${error.message} ${error.code ?? ''}`))
    throw new Error(known ? known[1] : 'Não foi possível criar a conta agora. Tente de novo em instantes.')
  }
  throw new Error('Não encontramos um endereço livre para o seu nome. Fale com a Impulsigo.')
}

export async function signUp(input: { name: string; email: string; password: string }): Promise<{ needsConfirmation: boolean }> {
  const supabase = await requireSupabase()
  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim().toLowerCase(),
    password: input.password,
    options: { data: { full_name: input.name.trim() }, emailRedirectTo: `${window.location.origin}/dashboard` },
  })
  if (error) {
    if (/already registered|already exists/i.test(error.message)) throw new Error('Este e-mail já tem cadastro. Entre com sua senha.')
    if (/password/i.test(error.message)) throw new Error('Senha fraca: use pelo menos 8 caracteres, com letras e números.')
    if (/rate limit|too many/i.test(error.message)) throw new Error('Muitas tentativas. Aguarde alguns minutos.')
    if (/signups? not allowed|disabled/i.test(error.message)) throw new Error('O cadastro pelo site ainda não foi liberado. Fale com a Impulsigo.')
    throw new Error('Não foi possível criar o acesso agora. Tente de novo em instantes.')
  }
  return { needsConfirmation: !data.session }
}

export async function requestPasswordReset(email: string): Promise<void> {
  const supabase = await requireSupabase()
  // Resposta igual com ou sem cadastro (não revela quem tem conta).
  await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: `${window.location.origin}/redefinir-senha` })
}
