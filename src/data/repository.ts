/**
 * Camada de acesso a dados. É o ÚNICO módulo que as telas usam para ler dados.
 * Hoje lê arquivos fictícios; na fase 1 passa a consultar a view `public_lots`
 * no Supabase, mantendo as mesmas assinaturas.
 */
import { mockLots } from './mock-lots'
import { mockSources } from './mock-sources'
import type { Lot, Source } from './types'
import { currentPrice, discount, nextRoundDate, pricePerM2, type CurrentPrice } from '@/lib/pricing'
import type { LotFilters } from '@/lib/filters'

export interface LotView {
  lot: Lot
  source: Source
  price: CurrentPrice
  discount: number | null
  pricePerM2: number | null
  nextRoundAt: Date | null
}

const sourcesById = new Map(mockSources.map((s) => [s.id, s]))

export function getSource(id: string): Source | undefined {
  return sourcesById.get(id)
}

export function listSources(): Source[] {
  return mockSources
}

/** Fontes que publicam lotes hoje (catálogo ativo). */
export function listActiveSources(): Source[] {
  return mockSources.filter((s) => s.active)
}

export function toView(lot: Lot, now: Date): LotView {
  const source = sourcesById.get(lot.sourceId)
  if (!source) throw new Error(`Fonte desconhecida: ${lot.sourceId}`)
  const price = currentPrice(lot, now)
  const area = lot.privateAreaM2 ?? lot.totalAreaM2
  return {
    lot,
    source,
    price,
    discount: discount(price.value, lot.appraisalValue),
    pricePerM2: pricePerM2(price.value, area),
    nextRoundAt: nextRoundDate(lot, now),
  }
}

/** Lotes que aparecem na busca: abertos e com preço calculável. */
export function listSearchableLots(now: Date): LotView[] {
  return mockLots
    .filter((l) => l.status === 'aberto')
    .map((l) => toView(l, now))
    .filter((v) => v.price.value !== null)
}

export function getLotView(id: string, now: Date): LotView | undefined {
  const lot = mockLots.find((l) => l.id === id)
  return lot ? toView(lot, now) : undefined
}

export function listCities(): string[] {
  return [...new Set(mockLots.map((l) => l.city))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
}

export function searchLots(filters: LotFilters, now: Date): LotView[] {
  const dayMs = 86_400_000
  const items = listSearchableLots(now).filter((v) => {
    const { lot } = v
    const price = v.price.value ?? 0
    if (filters.city && lot.city !== filters.city) return false
    if (filters.types.length && !filters.types.includes(lot.type)) return false
    if (filters.priceMin !== null && price < filters.priceMin) return false
    if (filters.priceMax !== null && price > filters.priceMax) return false
    if (filters.modalities.length && !filters.modalities.includes(lot.modality)) return false
    if (filters.minDiscount !== null && (v.discount ?? 0) < filters.minDiscount) return false
    if (filters.financing && !lot.acceptsFinancing) return false
    if (filters.fgts && !lot.acceptsFgts) return false
    if (filters.sources.length && !filters.sources.includes(lot.sourceId)) return false
    if (filters.roundWithinDays !== null) {
      if (!v.nextRoundAt) return false
      const diff = v.nextRoundAt.getTime() - now.getTime()
      if (diff > filters.roundWithinDays * dayMs) return false
    }
    return true
  })
  return sortLots(items, filters.sort)
}

function sortLots(items: LotView[], sort: LotFilters['sort']): LotView[] {
  const byNullLast = (a: number | null, b: number | null, dir: 1 | -1) => {
    if (a === null && b === null) return 0
    if (a === null) return 1
    if (b === null) return -1
    return (a - b) * dir
  }
  const sorted = [...items]
  switch (sort) {
    case 'preco-asc':
      return sorted.sort((a, b) => byNullLast(a.price.value, b.price.value, 1))
    case 'preco-desc':
      return sorted.sort((a, b) => byNullLast(a.price.value, b.price.value, -1))
    case 'desconto-desc':
      return sorted.sort((a, b) => byNullLast(a.discount, b.discount, -1))
    case 'praca-asc':
      return sorted.sort((a, b) => byNullLast(a.nextRoundAt?.getTime() ?? null, b.nextRoundAt?.getTime() ?? null, 1))
    case 'area-desc':
      return sorted.sort((a, b) =>
        byNullLast(a.lot.privateAreaM2 ?? a.lot.totalAreaM2, b.lot.privateAreaM2 ?? b.lot.totalAreaM2, -1),
      )
    case 'm2-asc':
      return sorted.sort((a, b) => byNullLast(a.pricePerM2, b.pricePerM2, 1))
    case 'recentes':
      return sorted.sort((a, b) => b.lot.firstSeenAt.localeCompare(a.lot.firstSeenAt))
  }
}

export interface HomeStats {
  activeLots: number
  activeSources: number
  cities: { city: string; count: number; minPrice: number }[]
  lastUpdateAt: string
}

export function getHomeStats(now: Date): HomeStats {
  const lots = listSearchableLots(now)
  const byCity = new Map<string, { count: number; minPrice: number }>()
  for (const v of lots) {
    const price = v.price.value ?? 0
    const cur = byCity.get(v.lot.city)
    if (cur) {
      cur.count++
      cur.minPrice = Math.min(cur.minPrice, price)
    } else byCity.set(v.lot.city, { count: 1, minPrice: price })
  }
  const active = listActiveSources()
  const lastUpdateAt = active.map((s) => s.lastSuccessAt).sort().at(-1) ?? new Date().toISOString()
  return {
    activeLots: lots.length,
    activeSources: active.length,
    cities: [...byCity.entries()]
      .map(([city, v]) => ({ city, ...v }))
      .sort((a, b) => b.count - a.count || a.city.localeCompare(b.city, 'pt-BR')),
    lastUpdateAt,
  }
}
