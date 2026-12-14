import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { fallbackProfile, loadProfile, type Profile } from '../lib/publicApi'

/** Contatos do cadastro dele na Impulsigo, carregados uma vez (com os dados fixos enquanto carrega). */
const Ctx = createContext<Profile>(fallbackProfile())

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile>(fallbackProfile)
  useEffect(() => {
    let alive = true
    void loadProfile().then((p) => alive && setProfile(p))
    return () => {
      alive = false
    }
  }, [])
  return <Ctx.Provider value={profile}>{children}</Ctx.Provider>
}

export const useProfile = () => useContext(Ctx)
