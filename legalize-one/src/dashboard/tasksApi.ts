import { requireSupabase } from '@/lib/supabase'
import { PanelError, friendlyDbError } from './propertiesApi'

/** Lembretes e visitas com data (tabela crm_tasks, migration 0014). Acesso: políticas do banco (RLS). */
export type TaskKind = 'task' | 'call' | 'visit' | 'follow_up'

export const TASK_KIND_LABELS: Record<TaskKind, string> = {
  visit: 'Visita',
  call: 'Ligação',
  follow_up: 'Retorno',
  task: 'Tarefa',
}

export interface CrmTask {
  id: string
  tenant_id: string
  lead_id: string | null
  property_id: string | null
  kind: TaskKind
  title: string
  notes: string | null
  due_at: string
  done_at: string | null
}

const COLUMNS = 'id, tenant_id, lead_id, property_id, kind, title, notes, due_at, done_at'

export async function listOpenTasks(tenantId: string): Promise<CrmTask[]> {
  const supabase = await requireSupabase()
  const { data, error } = await supabase
    .from('crm_tasks')
    .select(COLUMNS)
    .eq('tenant_id', tenantId)
    .is('done_at', null)
    .order('due_at', { ascending: true })
    .limit(200)
  if (error) throw new PanelError(friendlyDbError(error))
  return (data ?? []) as CrmTask[]
}

export async function createTask(
  tenantId: string,
  input: { title: string; kind: TaskKind; due_at: string; lead_id?: string | null; property_id?: string | null },
): Promise<CrmTask> {
  const title = input.title.trim()
  if (title.length < 2) throw new PanelError('Descreva o lembrete (ex.: "Ligar para a Carla").')
  const supabase = await requireSupabase()
  const { data, error } = await supabase
    .from('crm_tasks')
    .insert({ ...input, title, tenant_id: tenantId })
    .select(COLUMNS)
    .single()
  if (error) throw new PanelError(friendlyDbError(error))
  return data as CrmTask
}

export async function completeTask(tenantId: string, id: string): Promise<void> {
  const supabase = await requireSupabase()
  const { data, error } = await supabase
    .from('crm_tasks')
    .update({ done_at: new Date().toISOString() })
    .eq('tenant_id', tenantId)
    .eq('id', id)
    .select('id')
  if (error) throw new PanelError(friendlyDbError(error))
  if (!data?.length) throw new PanelError('Você não tem permissão para concluir este lembrete.')
}
