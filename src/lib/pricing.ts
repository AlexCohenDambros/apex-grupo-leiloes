import type { Lot, LotRound } from '@/data/types'

export type PriceBasis = 'lance-atual' | 'praca' | 'venda-direta' | 'sem-preco'

export interface CurrentPrice {
  value: number | null
  basis: PriceBasis
  /** Praça usada no cálculo, quando houver. */
  round: LotRound | null
}

/**
 * Praça em andamento ou a próxima.
 * Cada praça vale até o fim do dia em que acontece; depois disso, se o lote seguiu
 * aberto, passa a valer a praça seguinte (e o seu valor mínimo, menor).
 * Retorna null quando todas as praças já passaram.
 */
export function activeRound(rounds: LotRound[], now: Date): LotRound | null {
  const sorted = [...rounds].sort((a, b) => a.number - b.number)
  return sorted.find((round) => now <= endOfDay(new Date(round.startsAt))) ?? null
}

/**
 * Preço vigente (seção Modelo de dados do plano):
 * o lance atual quando maior que zero; senão o valor mínimo da praça em andamento
 * ou da próxima; numa venda direta, o preço publicado.
 */
export function currentPrice(lot: Lot, now: Date): CurrentPrice {
  if (lot.currentBid > 0) {
    return { value: lot.currentBid, basis: 'lance-atual', round: activeRound(lot.rounds, now) }
  }
  if (lot.rounds.length > 0) {
    const round = activeRound(lot.rounds, now)
    if (round) return { value: round.minimumValue, basis: 'praca', round }
    return { value: null, basis: 'sem-preco', round: null }
  }
  if (lot.directSalePrice && lot.directSalePrice > 0) {
    return { value: lot.directSalePrice, basis: 'venda-direta', round: null }
  }
  return { value: null, basis: 'sem-preco', round: null }
}

/**
 * Desconto = 1 − preço vigente / avaliação, calculado sempre pela ferramenta.
 * Sem avaliação válida, ou sem preço, o desconto fica vazio em vez de virar 100%.
 */
export function discount(price: number | null, appraisal: number | null): number | null {
  if (price === null || appraisal === null || appraisal <= 0 || price <= 0) return null
  const d = 1 - price / appraisal
  return d > 0 ? d : 0
}

export function pricePerM2(price: number | null, areaM2: number | null): number | null {
  if (price === null || areaM2 === null || areaM2 <= 0) return null
  return price / areaM2
}

/** Próxima data relevante do lote (início da praça vigente), para ordenar e contar. */
export function nextRoundDate(lot: Lot, now: Date): Date | null {
  const round = activeRound(lot.rounds, now)
  return round ? new Date(round.startsAt) : null
}

function endOfDay(d: Date): Date {
  const e = new Date(d)
  e.setHours(23, 59, 59, 999)
  return e
}
