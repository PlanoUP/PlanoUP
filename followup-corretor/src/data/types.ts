/** Etapas do funil como o corretor vê. Por baixo, usam as etapas do CRM do Impulsigo (lead_status). */
export type Stage = 'novo' | 'contato' | 'visita' | 'proposta' | 'negociacao' | 'fechado' | 'frio'
export type DbStatus = 'new' | 'contacted' | 'qualified' | 'visit_scheduled' | 'negotiation' | 'proposal' | 'converted' | 'lost'
export type Temperature = 'quente' | 'morno' | 'frio'
export type Outcome = 'replied' | 'no_answer' | 'visit' | 'cold' | 'closed'
export type PropertyState = 'disponivel' | 'reservado' | 'vendido'
export type ScriptStage =
  | 'first_contact'
  | 'follow_up'
  | 'visit'
  | 'post_visit'
  | 'proposal'
  | 'objection'
  | 'closing'
  | 'reactivation'
  | 'post_sale'

export interface Lead {
  id: string
  name: string
  phone: string | null
  source: string | null
  stage: Stage
  temperature: Temperature | null
  value: number | null
  notes: string | null
  nextAt: string | null
  lastContactAt: string | null
  createdAt: string
  example: boolean
}

export interface LeadInput {
  name: string
  phone: string | null
  source: string | null
  stage: Stage
  temperature: Temperature | null
  value: number | null
  notes: string | null
  nextAt: string | null
}

export interface HistoryItem {
  id: string
  at: string
  kind: 'created' | 'stage' | 'contact' | 'note'
  outcome?: Outcome
  stage?: Stage
  text?: string | null
}

export interface Photo {
  id: string
  url: string
  thumb: string
  isCover: boolean
}

export interface Property {
  id: string
  title: string
  type: string
  purpose: 'venda' | 'aluguel'
  neighborhood: string | null
  city: string | null
  price: number | null
  bedrooms: number
  bathrooms: number
  parking: number
  area: number | null
  notes: string | null
  state: PropertyState
  cover: string | null
  example: boolean
  updatedAt: string
}

export interface PropertyInput {
  title: string
  type: string
  purpose: 'venda' | 'aluguel'
  neighborhood: string | null
  city: string | null
  price: number | null
  bedrooms: number
  bathrooms: number
  parking: number
  area: number | null
  notes: string | null
  state: PropertyState
}

export interface Script {
  id: string
  stage: ScriptStage
  title: string
  body: string
  position: number
}

export interface Interest {
  leadId: string
  propertyId: string
}

export interface Profile {
  name: string
  whatsapp: string | null
  creci: string | null
  city: string | null
  photo: string | null
}

export type Plan = 'essencial' | 'pro'

export interface Account {
  tenantId: string
  brokerId: string
  userId: string
  email: string
  plan: Plan
}

/** Site do corretor (plano Pro). */
export interface SiteSettings {
  slug: string | null
  published: boolean
  headline: string | null
  bio: string | null
}

/** Tudo que o app usa vem desta interface: banco real (Supabase) ou demonstração em memória. */
export interface Repo {
  readonly demo: boolean
  account(): Account
  listLeads(): Promise<Lead[]>
  createLead(input: LeadInput, example?: boolean): Promise<Lead>
  updateLead(id: string, input: Partial<LeadInput>): Promise<void>
  deleteLead(id: string): Promise<void>
  registerOutcome(id: string, outcome: Outcome, next: string | null, note: string | null): Promise<void>
  history(id: string): Promise<HistoryItem[]>
  addNote(id: string, text: string): Promise<void>

  listProperties(): Promise<Property[]>
  createProperty(input: PropertyInput, example?: boolean, cover?: string): Promise<Property>
  updateProperty(id: string, input: PropertyInput): Promise<void>
  deleteProperty(id: string): Promise<void>
  listPhotos(propertyId: string): Promise<Photo[]>
  addPhoto(propertyId: string, file: File): Promise<void>
  setCover(propertyId: string, photo: Photo): Promise<void>
  deletePhoto(propertyId: string, photo: Photo): Promise<void>

  listInterests(): Promise<Interest[]>
  setInterest(leadId: string, propertyId: string, on: boolean): Promise<void>

  listScripts(): Promise<Script[]>
  saveScript(script: Omit<Script, 'id'> & { id?: string }): Promise<void>
  deleteScript(id: string): Promise<void>
  restoreScripts(): Promise<void>

  outcomeStats(days: number): Promise<{ total: number; answered: number }>

  getProfile(): Promise<Profile>
  saveProfile(profile: Profile): Promise<void>
  uploadProfilePhoto(file: File): Promise<string>

  removeExamples(): Promise<void>

  getSite(): Promise<SiteSettings>
  saveSite(site: SiteSettings): Promise<void>
  /** "Já paguei o upgrade": sobe a conta para o Pro se a compra do upgrade já chegou. */
  claimUpgrade(): Promise<{ ok: boolean; message?: string }>
}
