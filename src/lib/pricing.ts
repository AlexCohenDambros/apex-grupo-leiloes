import type { Lot, LotRound } from '@/data/types'

/**
 * Regras de preço. A MESMA lógica existe no banco (função public.lots_compute_pricing,
 * em supabase/migrations/20261211000000_lots.sql): o banco usa estas regras para filtrar
 * e ordenar, e a simulação local usa este arquivo. Mudou aqui, mude lá também.
 */

export type PriceBasis = 'lance-atual' | 'praca' | 'praca-encerrada' | 'venda-direta' | 'sem-preco'

/** Situação do leilão no tempo: praça marcada, acontecendo hoje ou já passada. */
export type RoundState = 'agendada' | 'em-andamento' | 'encerrada'

export interface CurrentPrice {
  value: number | null
  basis: PriceBasis
  /** Praça usada no cálculo, quando houver. */
  round: LotRound | null
}

/** Os horários das praças seguem o fuso de Brasília, sem horário de verão desde 2019. */
const SAO_PAULO_OFFSET_MS = -3 * 3_600_000
const DAY_MS = 86_400_000

/** Instante em que termina o dia (em Brasília) em que a praça acontece: a praça vale até ali. */
export function roundValidUntil(startsAt: string | Date): Date {
  const t = new Date(startsAt).getTime() + SAO_PAULO_OFFSET_MS
  const startOfLocalDay = Math.floor(t / DAY_MS) * DAY_MS
  return new Date(startOfLocalDay + DAY_MS - SAO_PAULO_OFFSET_MS)
}

/**
 * Praça em andamento ou a próxima. Cada praça vale até o fim do dia em que acontece;
 * depois disso, se o lote seguiu aberto, passa a valer a seguinte (e o seu mínimo, menor).
 * Retorna null quando todas as praças já passaram.
 */
export function activeRound(rounds: LotRound[], now: Date): LotRound | null {
  const sorted = [...rounds].sort((a, b) => a.number - b.number)
  return sorted.find((round) => now < roundValidUntil(round.startsAt)) ?? null
}

function lastRound(rounds: LotRound[]): LotRound | null {
  return [...rounds].sort((a, b) => b.number - a.number)[0] ?? null
}

/**
 * Preço vigente (seção Modelo de dados do plano):
 * o lance atual quando maior que zero; senão o mínimo da praça em andamento ou da próxima;
 * com todas as praças passadas, o mínimo da última como referência (praça encerrada);
 * numa venda direta, o preço publicado.
 */
export function currentPrice(lot: Lot, now: Date): CurrentPrice {
  const active = activeRound(lot.rounds, now)
  if (lot.currentBid > 0) return { value: lot.currentBid, basis: 'lance-atual', round: active }
  if (lot.rounds.length > 0) {
    if (active) return { value: active.minimumValue, basis: 'praca', round: active }
    const last = lastRound(lot.rounds)
    return { value: last?.minimumValue ?? null, basis: 'praca-encerrada', round: last }
  }
  if (lot.directSalePrice && lot.directSalePrice > 0) {
    return { value: lot.directSalePrice, basis: 'venda-direta', round: null }
  }
  return { value: null, basis: 'sem-preco', round: null }
}

/** null para venda direta (sem praças). */
export function roundState(lot: Lot, now: Date): RoundState | null {
  if (lot.rounds.length === 0) return null
  const active = activeRound(lot.rounds, now)
  if (!active) return 'encerrada'
  return now >= new Date(active.startsAt) ? 'em-andamento' : 'agendada'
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

/** Início da praça vigente (pode estar no passado se ela acontece hoje), para ordenar e contar. */
export function nextRoundDate(lot: Lot, now: Date): Date | null {
  const round = activeRound(lot.rounds, now)
  return round ? new Date(round.startsAt) : null
}
