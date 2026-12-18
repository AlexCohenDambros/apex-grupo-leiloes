import type { PostgrestError, SupabaseClient } from '@supabase/supabase-js'
import type { Lot, LotRound, Source } from './types'
import type { CurrentPrice, RoundState } from '@/lib/pricing'
import { toPropertyType, type LotFilters } from '@/lib/filters'
import {
  DataError,
  PAGE_SIZE,
  pageCountOf,
  type FilterOptions,
  type LotRepository,
  type LotStats,
  type LotView,
} from './repositoryTypes'

/** Formato JSON de public.lot_card_json() e public.get_lot(). */
interface LotJson {
  id: string
  source_id: string
  source_name: string
  external_id: string
  title: string
  type: string
  uf: Lot['uf']
  city: string
  district: string
  street: string
  private_area_m2: number | null
  total_area_m2: number | null
  bedrooms: number | null
  parking_spots: number | null
  modality: Lot['modality']
  consignor: string
  appraisal_value: number | null
  direct_sale_price: number | null
  current_bid: number
  status: Lot['status']
  accepts_financing: boolean
  accepts_fgts: boolean
  occupancy: Lot['occupancy']
  risk_flags: Lot['riskFlags']
  current_price: number | null
  price_basis: CurrentPrice['basis']
  price_round: number | null
  discount: number | null
  price_per_m2: number | null
  next_round_at: string | null
  round_state: RoundState | null
  first_seen_at: string
  last_seen_at: string
  rounds: { number: 1 | 2; starts_at: string; minimum_value: number }[]
  // Só em get_lot:
  lot_url?: string
  source_base_url?: string
  documents?: { kind: Lot['documents'][number]['kind']; url: string }[]
  history?: { at: string; field: 'preco' | 'status'; previous: string; next: string }[]
  also_listed?: { source_id: string; source_name: string; url: string }[]
}

const num = (v: number | string | null | undefined): number | null => (v === null || v === undefined ? null : Number(v))

function toView(j: LotJson): LotView {
  const rounds: LotRound[] = j.rounds.map((r) => ({ number: r.number, startsAt: r.starts_at, minimumValue: Number(r.minimum_value) }))
  const lot: Lot = {
    id: j.id,
    sourceId: j.source_id,
    externalId: j.external_id,
    lotUrl: j.lot_url ?? '',
    alsoListedOn: (j.also_listed ?? []).map((a) => ({ sourceId: a.source_id, sourceName: a.source_name, url: a.url })),
    title: j.title,
    type: toPropertyType(j.type),
    uf: j.uf,
    city: j.city,
    district: j.district,
    street: j.street,
    privateAreaM2: num(j.private_area_m2),
    totalAreaM2: num(j.total_area_m2),
    bedrooms: j.bedrooms,
    parkingSpots: j.parking_spots,
    modality: j.modality,
    consignor: j.consignor,
    appraisalValue: num(j.appraisal_value),
    directSalePrice: num(j.direct_sale_price),
    currentBid: Number(j.current_bid),
    rounds,
    status: j.status,
    acceptsFinancing: j.accepts_financing,
    acceptsFgts: j.accepts_fgts,
    occupancy: j.occupancy,
    riskFlags: j.risk_flags,
    documents: j.documents ?? [],
    history: j.history ?? [],
    firstSeenAt: j.first_seen_at,
    lastSeenAt: j.last_seen_at,
  }
  return {
    lot,
    source: { id: j.source_id, name: j.source_name, baseUrl: j.source_base_url ?? '' },
    price: {
      value: num(j.current_price),
      basis: j.price_basis,
      round: rounds.find((r) => r.number === j.price_round) ?? null,
    },
    discount: num(j.discount),
    pricePerM2: num(j.price_per_m2),
    nextRoundAt: j.next_round_at ? new Date(j.next_round_at) : null,
    roundState: j.round_state,
  }
}

function fail(error: PostgrestError | null): never {
  if (error?.code === '42501') throw new DataError('Sua conta não tem acesso a estes dados. Entre de novo ou ative a conta.', 'forbidden')
  if (error?.message?.toLowerCase().includes('fetch')) throw new DataError('Sem conexão com o servidor. Verifique sua internet.', 'network')
  throw new DataError('Não foi possível carregar os imóveis agora. Tente de novo em instantes.')
}

export function createSupabaseRepository(supabase: SupabaseClient): LotRepository {
  async function rpc<T>(fn: string, args: Record<string, unknown> = {}, signal?: AbortSignal): Promise<T> {
    let query = supabase.rpc(fn, args)
    if (signal) query = query.abortSignal(signal)
    const { data, error } = await query
    if (signal?.aborted) throw new DOMException('Cancelado', 'AbortError')
    if (error) fail(error)
    return data as T
  }

  return {
    mode: 'supabase',

    async searchLots(filters: LotFilters, page: number, pageSize = PAGE_SIZE, signal?: AbortSignal) {
      const data = await rpc<{ total: number; page: number; page_size: number; items: LotJson[] }>(
        'search_lots',
        {
          p_city: filters.city,
          p_types: filters.types.length ? filters.types : null,
          p_price_min: filters.priceMin,
          p_price_max: filters.priceMax,
          p_modalities: filters.modalities.length ? filters.modalities : null,
          p_min_discount: filters.minDiscount,
          p_round_within_days: filters.roundWithinDays,
          p_financing: filters.financing,
          p_fgts: filters.fgts,
          p_sources: filters.sources.length ? filters.sources : null,
          p_sort: filters.sort,
          p_page: page,
          p_page_size: pageSize,
        },
        signal,
      )
      return {
        items: data.items.map(toView),
        total: Number(data.total),
        page: data.page,
        pageSize: data.page_size,
        pageCount: pageCountOf(Number(data.total), data.page_size),
      }
    },

    async getLot(slug, signal) {
      const data = await rpc<LotJson | null>('get_lot', { p_slug: slug }, signal)
      return data ? toView(data) : null
    },

    async getFilterOptions(signal) {
      return rpc<FilterOptions>('get_lot_filter_options', {}, signal)
    },

    async getStats(signal) {
      const data = await rpc<{
        active_lots: number
        active_sources: number
        last_update_at: string | null
        cities: { city: string; count: number; min_price: number }[]
      }>('get_lot_stats', {}, signal)
      const stats: LotStats = {
        activeLots: Number(data.active_lots),
        activeSources: Number(data.active_sources),
        lastUpdateAt: data.last_update_at,
        cities: data.cities.map((c) => ({ city: c.city, count: Number(c.count), minPrice: Number(c.min_price) })),
      }
      return stats
    },

    async getShowcase(limit, signal) {
      const data = await rpc<LotJson[]>('get_showcase_lots', { p_limit: limit }, signal)
      return data.map(toView)
    },

    async getSourceHealth(signal) {
      const data = await rpc<
        {
          id: string
          name: string
          base_url: string
          platform: string | null
          method: string | null
          frequency_per_day: number
          terms_status: Source['termsStatus']
          robots_status: Source['robotsStatus']
          active: boolean
          health: Source['health']
          last_success_at: string | null
          last_run: { read: number; added: number; changed: number; removed: number; parse_error_rate: number }
          clicks_7d: number
        }[]
      >('get_source_health', {}, signal)
      return data.map((s) => ({
        id: s.id,
        name: s.name,
        baseUrl: s.base_url,
        platform: s.platform ?? '',
        method: s.method ?? '',
        frequencyPerDay: s.frequency_per_day,
        termsStatus: s.terms_status,
        robotsStatus: s.robots_status,
        active: s.active,
        lastSuccessAt: s.last_success_at ?? '',
        lastRun: {
          read: Number(s.last_run.read),
          added: Number(s.last_run.added),
          changed: Number(s.last_run.changed),
          removed: Number(s.last_run.removed),
          parseErrorRate: Number(s.last_run.parse_error_rate),
        },
        clicks7d: Number(s.clicks_7d),
        health: s.health,
      }))
    },

    async registerClick(slug) {
      // Falha ao registrar o clique nunca impede a saída para o leiloeiro.
      await supabase.rpc('register_click', { p_slug: slug }).then(
        () => undefined,
        () => undefined,
      )
    },
  }
}
