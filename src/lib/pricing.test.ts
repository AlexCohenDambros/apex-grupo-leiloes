import { describe, expect, it } from 'vitest'
import { activeRound, currentPrice, discount, pricePerM2, roundState, roundValidUntil } from './pricing'
import type { Lot } from '@/data/types'

const now = new Date('2026-11-15T12:00:00-03:00')

function lot(partial: Partial<Lot>): Lot {
  return {
    id: 't', sourceId: 'caixa', externalId: '1', lotUrl: 'https://x', alsoListedOn: [],
    title: 't', type: 'casa', uf: 'PR', city: 'Curitiba', district: 'Centro', street: 'Rua A',
    privateAreaM2: 100, totalAreaM2: 200, bedrooms: 2, parkingSpots: 1, modality: 'extrajudicial',
    consignor: 'Banco', appraisalValue: 500000, directSalePrice: null, currentBid: 0, rounds: [],
    status: 'aberto', acceptsFinancing: false, acceptsFgts: false, occupancy: 'desocupado',
    riskFlags: [], documents: [], history: [], firstSeenAt: '', lastSeenAt: '',
    ...partial,
  }
}

const r1 = { number: 1 as const, startsAt: '2026-11-10T10:00:00-03:00', minimumValue: 500000 }
const r2 = { number: 2 as const, startsAt: '2026-11-20T10:00:00-03:00', minimumValue: 300000 }

describe('activeRound', () => {
  it('usa a 2ª praça depois que a 1ª passou', () => {
    expect(activeRound([r1, r2], now)?.number).toBe(2)
  })
  it('usa a 1ª praça enquanto ela não passou, mesmo fora de ordem no array', () => {
    expect(activeRound([r2, r1], new Date('2026-11-05T12:00:00-03:00'))?.number).toBe(1)
  })
  it('retorna null quando todas as praças passaram', () => {
    expect(activeRound([r1, r2], new Date('2026-11-25T12:00:00-03:00'))).toBeNull()
  })
})

describe('currentPrice', () => {
  it('na 2ª praça vale o mínimo da 2ª, não o da 1ª', () => {
    const p = currentPrice(lot({ rounds: [r1, r2] }), now)
    expect(p).toMatchObject({ value: 300000, basis: 'praca' })
  })
  it('lance atual maior que zero tem prioridade', () => {
    const p = currentPrice(lot({ rounds: [r1, r2], currentBid: 320000 }), now)
    expect(p).toMatchObject({ value: 320000, basis: 'lance-atual' })
  })
  it('venda direta usa o preço publicado', () => {
    const p = currentPrice(lot({ directSalePrice: 120000 }), now)
    expect(p).toMatchObject({ value: 120000, basis: 'venda-direta' })
  })
  it('com todas as praças passadas, usa o mínimo da última como referência', () => {
    const p = currentPrice(lot({ rounds: [r1] }), now)
    expect(p).toMatchObject({ value: 500000, basis: 'praca-encerrada' })
    expect(p.round?.number).toBe(1)
  })
  it('sem praça, sem lance e sem venda direta não há preço', () => {
    expect(currentPrice(lot({}), now)).toMatchObject({ value: null, basis: 'sem-preco' })
  })
})

describe('roundValidUntil', () => {
  it('a praça vale até a meia-noite de Brasília do dia em que acontece', () => {
    expect(roundValidUntil('2026-11-20T10:00:00-03:00').toISOString()).toBe('2026-11-21T03:00:00.000Z')
    // 23h em Brasília já é dia seguinte em UTC, mas a praça é do dia 20.
    expect(roundValidUntil('2026-11-20T23:30:00-03:00').toISOString()).toBe('2026-11-21T03:00:00.000Z')
  })
})

describe('roundState', () => {
  const today = { number: 1 as const, startsAt: '2026-11-15T10:00:00-03:00', minimumValue: 400000 }
  it('agendada antes do horário, em andamento depois, até o fim do dia', () => {
    expect(roundState(lot({ rounds: [today] }), new Date('2026-11-15T09:00:00-03:00'))).toBe('agendada')
    expect(roundState(lot({ rounds: [today] }), new Date('2026-11-15T10:30:00-03:00'))).toBe('em-andamento')
    expect(roundState(lot({ rounds: [today] }), new Date('2026-11-15T23:59:00-03:00'))).toBe('em-andamento')
  })
  it('encerrada quando todas as praças passaram', () => {
    expect(roundState(lot({ rounds: [today] }), new Date('2026-11-16T00:01:00-03:00'))).toBe('encerrada')
  })
  it('venda direta não tem situação de praça', () => {
    expect(roundState(lot({ directSalePrice: 1 }), now)).toBeNull()
  })
})

describe('discount', () => {
  it('calcula 1 − preço / avaliação', () => {
    expect(discount(300000, 500000)).toBeCloseTo(0.4)
  })
  it('fica vazio sem avaliação ou com avaliação zero, em vez de virar 100%', () => {
    expect(discount(300000, null)).toBeNull()
    expect(discount(300000, 0)).toBeNull()
  })
  it('nunca fica negativo quando o preço passa da avaliação', () => {
    expect(discount(600000, 500000)).toBe(0)
  })
})

describe('pricePerM2', () => {
  it('divide pelo m² e ignora área vazia', () => {
    expect(pricePerM2(300000, 100)).toBe(3000)
    expect(pricePerM2(300000, null)).toBeNull()
    expect(pricePerM2(300000, 0)).toBeNull()
  })
})
