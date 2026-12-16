import { applyOutcome } from '../lib/followup.ts'
import { DEFAULT_SCRIPTS, DEFAULT_SCRIPTS_PRO } from './defaultScripts.ts'
import { EXAMPLE_PHOTOS, EXAMPLE_PROPERTIES, examplePhoto, exampleLeads } from './examples.ts'
import type { Account, SiteSettings, HistoryItem, Interest, Lead, LeadInput, Outcome, Photo, Profile, Property, PropertyInput, Repo, Script } from './types.ts'

const uid = () => crypto.randomUUID()
const pause = () => new Promise((r) => setTimeout(r, 120))

/** Demonstração: tudo em memória, com dados fictícios. Não acessa nem altera nenhum banco. */
export class DemoRepo implements Repo {
  readonly demo = true
  private leads: Lead[] = []
  private props: Property[] = []
  private photos = new Map<string, Photo[]>()
  private interests: Interest[] = []
  private scripts: Script[] = []
  private events = new Map<string, HistoryItem[]>()
  private outcomes: { at: number; outcome: Outcome }[] = []
  private profile: Profile = { name: 'Você (demonstração)', whatsapp: null, creci: null, city: 'Natal/RN', photo: null }

  private readonly plan: 'essencial' | 'pro'
  constructor(now = new Date(), plan: 'essencial' | 'pro' = 'pro') {
    this.plan = plan
    // Já começa a baixar as capas (são leves, ~30 KB cada) para os imóveis abrirem com foto.
    if (typeof Image !== 'undefined') {
      for (const photos of EXAMPLE_PHOTOS) {
        const img = new Image()
        img.decoding = 'async'
        img.src = examplePhoto(photos[0], true)
      }
    }
    this.props = EXAMPLE_PROPERTIES.map((p, i) => ({
      ...p,
      id: uid(),
      cover: examplePhoto(EXAMPLE_PHOTOS[i][0], true),
      example: false,
      updatedAt: new Date(now.getTime() - i * 864e5).toISOString(),
    }))
    this.props.forEach((p, i) =>
      this.photos.set(
        p.id,
        EXAMPLE_PHOTOS[i].map((name, j) => ({ id: uid(), url: examplePhoto(name), thumb: examplePhoto(name, true), isCover: j === 0 })),
      ),
    )
    for (const [i, l] of exampleLeads(now).entries()) {
      const { interest, lastDays, ...input } = l
      const lead: Lead = {
        ...input,
        name: input.name.replace(' (exemplo)', ''),
        id: uid(),
        lastContactAt: lastDays == null ? null : new Date(now.getTime() - lastDays * 864e5).toISOString(),
        // Cadastro sempre antes da última conversa, para o histórico fazer sentido.
        createdAt: new Date(now.getTime() - Math.max(12 - i, (lastDays ?? 0) + 3) * 864e5).toISOString(),
        example: false,
      }
      this.leads.push(lead)
      for (const idx of interest) this.interests.push({ leadId: lead.id, propertyId: this.props[idx].id })
      const hist: HistoryItem[] = [{ id: uid(), at: lead.createdAt, kind: 'created' }]
      if (lead.lastContactAt) hist.unshift({ id: uid(), at: lead.lastContactAt, kind: 'contact', outcome: 'replied' })
      this.events.set(lead.id, hist)
    }
    this.outcomes = [
      ...Array.from({ length: 9 }, (_, i) => ({ at: now.getTime() - i * 864e5, outcome: 'replied' as Outcome })),
      ...Array.from({ length: 5 }, (_, i) => ({ at: now.getTime() - i * 864e5, outcome: 'no_answer' as Outcome })),
    ]
    this.scripts = [...DEFAULT_SCRIPTS, ...DEFAULT_SCRIPTS_PRO].map((s, i) => ({ ...s, id: uid(), position: i }))
  }

  account(): Account {
    return { tenantId: 'demo', brokerId: 'demo', userId: 'demo', email: 'demonstracao@exemplo.com', plan: this.plan }
  }

  async listLeads() {
    await pause()
    return this.leads.map((l) => ({ ...l }))
  }
  async createLead(input: LeadInput) {
    const lead: Lead = { ...input, id: uid(), lastContactAt: null, createdAt: new Date().toISOString(), example: false }
    this.leads.unshift(lead)
    this.events.set(lead.id, [{ id: uid(), at: lead.createdAt, kind: 'created' }])
    return { ...lead }
  }
  async updateLead(id: string, input: Partial<LeadInput>) {
    const lead = this.leads.find((l) => l.id === id)
    if (!lead) return
    if (input.stage && input.stage !== lead.stage) this.push(id, { kind: 'stage', stage: input.stage })
    Object.assign(lead, input)
  }
  async deleteLead(id: string) {
    this.leads = this.leads.filter((l) => l.id !== id)
    this.interests = this.interests.filter((i) => i.leadId !== id)
  }
  async registerOutcome(id: string, outcome: Outcome, next: string | null, note: string | null) {
    const lead = this.leads.find((l) => l.id === id)
    if (!lead) return
    const r = applyOutcome(lead, outcome, new Date(), next)
    this.push(id, { kind: 'contact', outcome, text: note })
    if (r.stage !== lead.stage) this.push(id, { kind: 'stage', stage: r.stage })
    Object.assign(lead, r, { lastContactAt: new Date().toISOString() })
    this.outcomes.push({ at: Date.now(), outcome })
  }
  private push(id: string, item: Omit<HistoryItem, 'id' | 'at'>) {
    const list = this.events.get(id) ?? []
    list.unshift({ ...item, id: uid(), at: new Date().toISOString() })
    this.events.set(id, list)
  }
  async history(id: string) {
    await pause()
    return [...(this.events.get(id) ?? [])]
  }
  async addNote(id: string, text: string) {
    this.push(id, { kind: 'note', text })
  }

  async listProperties() {
    await pause()
    return this.props.map((p) => ({ ...p }))
  }
  async createProperty(input: PropertyInput) {
    const p: Property = { ...input, id: uid(), cover: null, example: false, updatedAt: new Date().toISOString() }
    this.props.unshift(p)
    return { ...p }
  }
  async updateProperty(id: string, input: PropertyInput) {
    const p = this.props.find((x) => x.id === id)
    if (p) Object.assign(p, input, { updatedAt: new Date().toISOString() })
  }
  async deleteProperty(id: string) {
    this.props = this.props.filter((p) => p.id !== id)
    this.interests = this.interests.filter((i) => i.propertyId !== id)
    for (const ph of this.photos.get(id) ?? []) if (ph.url.startsWith('blob:')) URL.revokeObjectURL(ph.url)
    this.photos.delete(id)
  }
  async listPhotos(propertyId: string) {
    return [...(this.photos.get(propertyId) ?? [])]
  }
  async addPhoto(propertyId: string, file: File) {
    const list = this.photos.get(propertyId) ?? []
    const url = URL.createObjectURL(file)
    list.push({ id: uid(), url, thumb: url, isCover: list.length === 0 })
    this.photos.set(propertyId, list)
    this.syncCover(propertyId)
  }
  private syncCover(propertyId: string) {
    const p = this.props.find((x) => x.id === propertyId)
    const cover = (this.photos.get(propertyId) ?? []).find((ph) => ph.isCover)
    if (p) p.cover = cover?.thumb ?? null
  }
  async setCover(propertyId: string, photo: Photo) {
    for (const ph of this.photos.get(propertyId) ?? []) ph.isCover = ph.id === photo.id
    this.syncCover(propertyId)
  }
  async deletePhoto(propertyId: string, photo: Photo) {
    let list = (this.photos.get(propertyId) ?? []).filter((p) => p.id !== photo.id)
    if (photo.isCover && list[0]) list = list.map((p, i) => ({ ...p, isCover: i === 0 }))
    this.photos.set(propertyId, list)
    this.syncCover(propertyId)
  }

  async listInterests() {
    return [...this.interests]
  }
  async setInterest(leadId: string, propertyId: string, on: boolean) {
    this.interests = this.interests.filter((i) => !(i.leadId === leadId && i.propertyId === propertyId))
    if (on) this.interests.push({ leadId, propertyId })
  }

  async listScripts() {
    await pause()
    return this.scripts.map((s) => ({ ...s }))
  }
  async saveScript(s: Omit<Script, 'id'> & { id?: string }) {
    if (s.id) Object.assign(this.scripts.find((x) => x.id === s.id) ?? {}, s)
    else this.scripts.push({ ...s, id: uid() })
  }
  async deleteScript(id: string) {
    this.scripts = this.scripts.filter((s) => s.id !== id)
  }
  async restoreScripts() {
    const have = new Set(this.scripts.map((s) => s.title))
    ;[...DEFAULT_SCRIPTS, ...DEFAULT_SCRIPTS_PRO].forEach((s, i) => {
      if (!have.has(s.title)) this.scripts.push({ ...s, id: uid(), position: i })
    })
  }

  async outcomeStats(days: number) {
    const since = Date.now() - days * 864e5
    const recent = this.outcomes.filter((o) => o.at >= since)
    return { total: recent.length, answered: recent.filter((o) => o.outcome !== 'no_answer' && o.outcome !== 'cold').length }
  }

  async getProfile() {
    return { ...this.profile }
  }
  async saveProfile(p: Profile) {
    this.profile = { ...p }
  }
  async uploadProfilePhoto(file: File) {
    return URL.createObjectURL(file)
  }
  async removeExamples() {
    /* na demonstração tudo já é exemplo */
  }
  private site: SiteSettings = { slug: 'exemplo', published: true, headline: 'Casas e apartamentos em Natal e Parnamirim', bio: null }
  async getSite() {
    return { ...this.site }
  }
  async saveSite(site: SiteSettings) {
    this.site = { ...site }
  }
  async claimUpgrade() {
    return { ok: true }
  }
}
