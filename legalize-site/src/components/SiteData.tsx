import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { loadProperties, type PublicPhoto, type PublicProperty } from '../lib/publicApi'

/** Foto real de cidade (Wikimedia Commons), baixada na publicação com autor e licença. */
export interface RegionPhoto {
  id: string
  city: string
  place: string
  author: string
  license: string
  licenseUrl: string | null
  page: string
}

interface SiteData {
  properties: PublicProperty[] | null
  photos: Map<string, PublicPhoto[]>
  loadError: boolean
  regionPhotos: RegionPhoto[]
}

const Ctx = createContext<SiteData>({ properties: null, photos: new Map(), loadError: false, regionPhotos: [] })

export function SiteDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<SiteData>({ properties: null, photos: new Map(), loadError: false, regionPhotos: [] })
  useEffect(() => {
    let alive = true
    loadProperties()
      .then((r) => alive && setData((d) => ({ ...d, properties: r.properties, photos: r.photos })))
      .catch(() => alive && setData((d) => ({ ...d, properties: [], loadError: true })))
    fetch('/regioes/creditos.json')
      .then((r) => (r.ok ? r.json() : []))
      .then((list: RegionPhoto[]) => alive && Array.isArray(list) && setData((d) => ({ ...d, regionPhotos: list })))
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])
  return <Ctx.Provider value={data}>{children}</Ctx.Provider>
}

export const useSiteData = () => useContext(Ctx)

export function photoSrc(id: string, width: 960 | 1920): string {
  return `/regioes/${id}-${width}.jpg`
}
