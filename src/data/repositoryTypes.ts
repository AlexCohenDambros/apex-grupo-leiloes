import type { Lot, Source } from './types'
import type { CurrentPrice, RoundState } from '@/lib/pricing'
import type { LotFilters } from '@/lib/filters'

/** Imóveis por página na busca. O banco aceita até 48. */
export const PAGE_SIZE = 12

export interface SourceRef {
  id: string
  name: string
  baseUrl: string
}

export interface LotView {
  lot: Lot
  source: SourceRef
  price: CurrentPrice
  discount: number | null
  pricePerM2: number | null
  /** Início da praça vigente (no passado quando ela acontece hoje). */
  nextRoundAt: Date | null
  /** null em venda direta. */
  roundState: RoundState | null
}

export interface SearchResult {
  items: LotView[]
  total: number
  page: number
  pageSize: number
  pageCount: number
}

export interface CityStat {
  city: string
  count: number
  minPrice: number
}

export interface LotStats {
  activeLots: number
  activeSources: number
  cities: CityStat[]
  lastUpdateAt: string | null
}

export interface FilterOptions {
  cities: string[]
  sources: { id: string; name: string }[]
}

/** Contrato da camada de dados. As telas só conhecem isto. */
export interface LotRepository {
  readonly mode: 'mock' | 'supabase'
  searchLots(filters: LotFilters, page: number, pageSize?: number, signal?: AbortSignal): Promise<SearchResult>
  getLot(slug: string, signal?: AbortSignal): Promise<LotView | null>
  getFilterOptions(signal?: AbortSignal): Promise<FilterOptions>
  /** Liberado também para visitantes (só números agregados). */
  getStats(signal?: AbortSignal): Promise<LotStats>
  /** Exemplos para a página de visitantes, sem link nem documentos. */
  getShowcase(limit: number, signal?: AbortSignal): Promise<LotView[]>
  getSourceHealth(signal?: AbortSignal): Promise<Source[]>
  registerClick(slug: string): Promise<void>
}

export class DataError extends Error {
  override name = 'DataError'
  readonly code: 'forbidden' | 'network' | 'unknown'
  constructor(message: string, code: DataError['code'] = 'unknown') {
    super(message)
    this.code = code
  }
}

export function pageCountOf(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize))
}
