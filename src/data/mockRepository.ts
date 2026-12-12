/**
 * Dados SIMULADOS, sem servidor (modo mock). Segue exatamente as regras da busca do banco
 * (search_lots em supabase/migrations/20261211000000_lots.sql): mesmos filtros, mesma
 * ordenação, encerrados por último e desempate pelo endereço do lote. O teste de paridade
 * compara os dois.
 */
import { mockLots } from './mock-lots'
import { mockSources } from './mock-sources'
import type { Lot } from './types'
import { currentPrice, discount, nextRoundDate, pricePerM2, roundState } from '@/lib/pricing'
import type { LotFilters } from '@/lib/filters'
import {
  PAGE_SIZE,
  pageCountOf,
  type LotRepository,
  type LotStats,
  type LotView,
  type SearchResult,
} from './repositoryTypes'

const sourcesById = new Map(mockSources.map((s) => [s.id, s]))
const DAY_MS = 86_400_000

export function toView(lot: Lot, now: Date): LotView {
  const source = sourcesById.get(lot.sourceId)
  if (!source) throw new Error(`Fonte desconhecida: ${lot.sourceId}`)
  const price = currentPrice(lot, now)
  return {
    lot: {
      ...lot,
      alsoListedOn: lot.alsoListedOn.map((a) => ({ ...a, sourceName: sourcesById.get(a.sourceId)?.name ?? a.sourceId })),
    },
    source: { id: source.id, name: source.name, baseUrl: source.baseUrl },
    price,
    discount: discount(price.value, lot.appraisalValue),
    pricePerM2: pricePerM2(price.value, lot.privateAreaM2 ?? lot.totalAreaM2),
    nextRoundAt: nextRoundDate(lot, now),
    roundState: roundState(lot, now),
  }
}

/** Lotes que aparecem na busca: abertos e com preço. */
function searchable(now: Date): LotView[] {
  return mockLots
    .filter((l) => l.status === 'aberto')
    .map((l) => toView(l, now))
    .filter((v) => v.price.value !== null)
}

/** Comparação por unidade de código, igual a `collate "C"` no Postgres. */
const byCode = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

function compareNullable(a: number | null, b: number | null, dir: 1 | -1): number {
  if (a === null && b === null) return 0
  if (a === null) return 1
  if (b === null) return -1
  return a === b ? 0 : (a - b) * dir
}

function sortKey(v: LotView, sort: LotFilters['sort']): [number | null, 1 | -1] {
  switch (sort) {
    case 'preco-asc':
      return [v.price.value, 1]
    case 'preco-desc':
      return [v.price.value, -1]
    case 'desconto-desc':
      return [v.discount, -1]
    case 'praca-asc':
      return [v.nextRoundAt?.getTime() ?? null, 1]
    case 'area-desc':
      return [v.lot.privateAreaM2 ?? v.lot.totalAreaM2, -1]
    case 'm2-asc':
      return [v.pricePerM2, 1]
    case 'recentes':
      return [new Date(v.lot.firstSeenAt).getTime(), -1]
  }
}

export function filterAndSort(filters: LotFilters, now: Date): LotView[] {
  const days = filters.roundWithinDays === null ? null : Math.min(Math.max(filters.roundWithinDays, 0), 365)
  const items = searchable(now).filter((v) => {
    const { lot } = v
    const price = v.price.value as number
    if (filters.city && lot.city !== filters.city) return false
    if (filters.types.length && !filters.types.includes(lot.type)) return false
    if (filters.priceMin !== null && price < filters.priceMin) return false
    if (filters.priceMax !== null && price > filters.priceMax) return false
    if (filters.modalities.length && !filters.modalities.includes(lot.modality)) return false
    if (filters.minDiscount !== null && (v.discount === null || v.discount < filters.minDiscount)) return false
    if (filters.financing && !lot.acceptsFinancing) return false
    if (filters.fgts && !lot.acceptsFgts) return false
    if (filters.sources.length && !filters.sources.includes(lot.sourceId)) return false
    if (days !== null) {
      if (!v.nextRoundAt) return false
      if (v.nextRoundAt.getTime() > now.getTime() + days * DAY_MS) return false
    }
    return true
  })
  return items.sort((a, b) => {
    const closedA = a.roundState === 'encerrada' ? 1 : 0
    const closedB = b.roundState === 'encerrada' ? 1 : 0
    if (closedA !== closedB) return closedA - closedB
    const [ka, dir] = sortKey(a, filters.sort)
    const [kb] = sortKey(b, filters.sort)
    return compareNullable(ka, kb, dir) || byCode(a.lot.id, b.lot.id)
  })
}

const LATENCY_MS = 180
function delay(signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(resolve, LATENCY_MS)
    signal?.addEventListener('abort', () => {
      clearTimeout(t)
      reject(new DOMException('Cancelado', 'AbortError'))
    })
  })
}

export function statsOf(now: Date): LotStats {
  const lots = searchable(now)
  const byCity = new Map<string, { count: number; minPrice: number }>()
  for (const v of lots) {
    const price = v.price.value as number
    const cur = byCity.get(v.lot.city)
    if (cur) {
      cur.count++
      cur.minPrice = Math.min(cur.minPrice, price)
    } else byCity.set(v.lot.city, { count: 1, minPrice: price })
  }
  const active = mockSources.filter((s) => s.active)
  return {
    activeLots: lots.length,
    activeSources: active.length,
    cities: [...byCity.entries()]
      .map(([city, v]) => ({ city, ...v }))
      .sort((a, b) => b.count - a.count || byCode(a.city, b.city)),
    lastUpdateAt: active.map((s) => s.lastSuccessAt).sort().at(-1) ?? null,
  }
}

export const mockRepository: LotRepository = {
  mode: 'mock',

  async searchLots(filters, page, pageSize = PAGE_SIZE, signal) {
    await delay(signal)
    const size = Math.min(Math.max(pageSize, 1), 48)
    const current = Math.min(Math.max(page, 1), 1000)
    const all = filterAndSort(filters, new Date())
    const result: SearchResult = {
      items: all.slice((current - 1) * size, current * size),
      total: all.length,
      page: current,
      pageSize: size,
      pageCount: pageCountOf(all.length, size),
    }
    return result
  },

  async getLot(slug, signal) {
    await delay(signal)
    const lot = mockLots.find((l) => l.id === slug)
    return lot ? toView(lot, new Date()) : null
  },

  async getFilterOptions(signal) {
    await delay(signal)
    const cities = [...new Set(searchable(new Date()).map((v) => v.lot.city))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
    const sources = mockSources
      .filter((s) => s.active)
      .map((s) => ({ id: s.id, name: s.name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    return { cities, sources }
  },

  async getStats(signal) {
    await delay(signal)
    return statsOf(new Date())
  },

  async getShowcase(limit, signal) {
    await delay(signal)
    return searchable(new Date())
      .filter((v) => v.roundState !== 'encerrada')
      .sort((a, b) => compareNullable(a.discount, b.discount, -1) || byCode(a.lot.id, b.lot.id))
      .slice(0, Math.min(Math.max(limit, 1), 6))
  },

  async getSourceHealth(signal) {
    await delay(signal)
    return [...mockSources].sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name, 'pt-BR'))
  },

  async registerClick() {
    /* simulação: nada a registrar */
  },
}
