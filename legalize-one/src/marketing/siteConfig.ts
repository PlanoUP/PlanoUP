import type { BrokerTemplate } from '@/broker/BrokerHeroView'
import { DEMO_PERSON } from './demoData'

/** Configuração do site do corretor (a mesma que o personalizador edita). */
export interface SiteConfig {
  name: string
  title: string
  tagline: string
  headline: string
  creci: string
  city: string
  region: string
  specialty: string
  years: number | null
  photo: string | null
  logo: string | null
  whatsapp: string
  instagram: string
  template: BrokerTemplate
  primary: string
  secondary: string
}

export const DEMO_SITE: SiteConfig = {
  name: DEMO_PERSON.name,
  title: DEMO_PERSON.title,
  tagline: DEMO_PERSON.tagline,
  headline: DEMO_PERSON.headline,
  creci: DEMO_PERSON.creci,
  city: `${DEMO_PERSON.city}/${DEMO_PERSON.state}`,
  region: 'Ponta Negra, Capim Macio, Tirol',
  specialty: 'Casas em condomínio, Primeiro imóvel',
  years: DEMO_PERSON.years,
  photo: DEMO_PERSON.photo,
  logo: null,
  whatsapp: '',
  instagram: '',
  template: 'signature',
  primary: '#071b2e',
  secondary: '#d9b47a',
}

