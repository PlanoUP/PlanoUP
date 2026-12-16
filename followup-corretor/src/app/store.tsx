import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Interest, Lead, Profile, Property, Repo, Script, SiteSettings } from '../data/types.ts'

interface Toast {
  id: number
  text: string
  tone: 'ok' | 'error'
}

interface Store {
  repo: Repo
  base: string
  leads: Lead[] | null
  properties: Property[] | null
  interests: Interest[]
  scripts: Script[] | null
  profile: Profile | null
  site: SiteSettings | null
  /** Endereço público do site do corretor (Pro), ou null. */
  siteUrl: string | null
  pro: boolean
  error: string | null
  reload: (what?: ('leads' | 'properties' | 'interests' | 'scripts' | 'profile' | 'site')[]) => Promise<void>
  toast: (text: string, tone?: 'ok' | 'error') => void
  toasts: Toast[]
  /** Roda uma ação, mostra o erro em aviso e devolve se deu certo. */
  run: (fn: () => Promise<unknown>, done?: string) => Promise<boolean>
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ repo, base, children }: { repo: Repo; base: string; children: ReactNode }) {
  const [leads, setLeads] = useState<Lead[] | null>(null)
  const [properties, setProperties] = useState<Property[] | null>(null)
  const [interests, setInterests] = useState<Interest[]>([])
  const [scripts, setScripts] = useState<Script[] | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [site, setSite] = useState<SiteSettings | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const seq = useRef(0)

  const toast = useCallback((text: string, tone: 'ok' | 'error' = 'ok') => {
    const id = ++seq.current
    setToasts((t) => [...t.slice(-2), { id, text, tone }])
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === 'error' ? 6000 : 3200)
  }, [])

  const reload = useCallback(
    async (what: ('leads' | 'properties' | 'interests' | 'scripts' | 'profile' | 'site')[] = ['leads', 'properties', 'interests', 'scripts', 'profile', 'site']) => {
      try {
        await Promise.all([
          what.includes('leads') && repo.listLeads().then(setLeads),
          what.includes('properties') && repo.listProperties().then(setProperties),
          what.includes('interests') && repo.listInterests().then(setInterests),
          what.includes('scripts') && repo.listScripts().then(setScripts),
          what.includes('profile') && repo.getProfile().then(setProfile),
          what.includes('site') && repo.getSite().then(setSite),
        ])
        setError(null)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Não foi possível carregar seus dados.')
      }
    },
    [repo],
  )

  useEffect(() => {
    void reload()
  }, [reload])

  const run = useCallback(
    async (fn: () => Promise<unknown>, done?: string) => {
      try {
        await fn()
        if (done) toast(done)
        return true
      } catch (e) {
        toast(e instanceof Error ? e.message : 'Não deu certo agora. Tente de novo.', 'error')
        return false
      }
    },
    [toast],
  )

  const pro = repo.account().plan === 'pro'
  const siteUrl = pro && site?.slug && site.published ? (repo.demo ? `${window.location.origin}/site-exemplo` : `${window.location.origin}/c/${site.slug}`) : null
  const value = useMemo(
    () => ({ repo, base, leads, properties, interests, scripts, profile, site, siteUrl, pro, error, reload, toast, toasts, run }),
    [repo, base, leads, properties, interests, scripts, profile, site, siteUrl, pro, error, reload, toast, toasts, run],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore fora do StoreProvider')
  return s
}

/** "agora" que muda a cada minuto, para a fila de hoje virar o dia sozinha. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(id)
  }, [])
  return now
}
