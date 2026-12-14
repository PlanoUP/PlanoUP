import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { getSession, loadAccount, onAuthChange, type Account } from '../lib/managerApi'
import { supabase } from '../lib/supabase'

export type ManagerState =
  | { status: 'loading' }
  | { status: 'offline' }
  | { status: 'signed-out' }
  | { status: 'no-access'; session: Session }
  | { status: 'ready'; session: Session; account: Account }

/** Sessão do gerente + conta da Legalize ligada a ela. */
export function useManager(): ManagerState {
  const [state, setState] = useState<ManagerState>(() => (supabase ? { status: 'loading' } : { status: 'offline' }))
  useEffect(() => {
    if (!supabase) return
    let alive = true
    const resolve = async (session: Session | null) => {
      if (!session) return alive && setState({ status: 'signed-out' })
      const account = await loadAccount(session.user.id).catch(() => null)
      if (!alive) return
      setState(account ? { status: 'ready', session, account } : { status: 'no-access', session })
    }
    void getSession().then(resolve)
    const off = onAuthChange((s) => void resolve(s))
    return () => {
      alive = false
      off()
    }
  }, [])
  return state
}
