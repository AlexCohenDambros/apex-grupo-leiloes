import { describe, expect, it } from 'vitest'
import { DEFAULT_FILTERS, parseFilters, serializeFilters } from './filters'

const sources = ['caixa', 'mega']
const cities = ['Curitiba', 'Londrina']

describe('parseFilters', () => {
  it('aceita só valores conhecidos e descarta o resto', () => {
    const f = parseFilters(
      new URLSearchParams('cidade=<script>&tipo=casa,xss,terreno&fonte=caixa,evil&ordem=drop&modalidade=judicial'),
      sources,
      cities,
    )
    expect(f.city).toBeNull()
    expect(f.types).toEqual(['casa', 'terreno'])
    expect(f.sources).toEqual(['caixa'])
    expect(f.modalities).toEqual(['judicial'])
    expect(f.sort).toBe(DEFAULT_FILTERS.sort)
  })

  it('rejeita números negativos, inválidos ou fora do limite', () => {
    const f = parseFilters(new URLSearchParams('min=-5&max=abc&desconto=500&praca=7'), sources, cities)
    expect(f.priceMin).toBeNull()
    expect(f.priceMax).toBeNull()
    expect(f.minDiscount).toBeNull()
    expect(f.roundWithinDays).toBe(7)
  })

  it('converte o desconto de porcentagem para fração', () => {
    expect(parseFilters(new URLSearchParams('desconto=30'), sources, cities).minDiscount).toBeCloseTo(0.3)
  })
})

describe('serializeFilters', () => {
  it('faz ida e volta sem perder nada', () => {
    const f = {
      ...DEFAULT_FILTERS,
      city: 'Curitiba',
      types: ['apartamento' as const],
      priceMax: 500000,
      minDiscount: 0.3,
      financing: true,
      sources: ['mega'],
      sort: 'desconto-desc' as const,
    }
    expect(parseFilters(serializeFilters(f), sources, cities)).toEqual(f)
  })

  it('não grava os valores padrão na URL', () => {
    expect(serializeFilters(DEFAULT_FILTERS).toString()).toBe('')
  })
})
