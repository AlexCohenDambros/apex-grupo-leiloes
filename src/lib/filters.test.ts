import { describe, expect, it } from 'vitest'
import { DEFAULT_FILTERS, parsePage, parseFilters, serializeFilters, toPropertyType } from './filters'

describe('toPropertyType', () => {
  it('mantém os tipos conhecidos, inclusive outro', () => {
    expect(toPropertyType('apartamento')).toBe('apartamento')
    expect(toPropertyType('area-rural')).toBe('area-rural')
    expect(toPropertyType('outro')).toBe('outro')
  })

  it('tipo desconhecido, vazio ou de outro formato vira outro', () => {
    expect(toPropertyType('loja')).toBe('outro')
    expect(toPropertyType('')).toBe('outro')
    expect(toPropertyType(null)).toBe('outro')
    expect(toPropertyType(7)).toBe('outro')
  })
})

describe('filtro de tipo na URL', () => {
  it('aceita o tipo outro', () => {
    expect(parseFilters(new URLSearchParams('tipo=outro,casa')).types).toEqual(['outro', 'casa'])
  })
})

describe('parseFilters', () => {
  it('aceita só valores válidos e descarta o resto', () => {
    const f = parseFilters(
      new URLSearchParams('cidade=<script>&tipo=casa,xss,terreno,casa&fonte=caixa,ev!l,MEGA&ordem=drop&modalidade=judicial'),
    )
    expect(f.city).toBeNull()
    expect(f.types).toEqual(['casa', 'terreno'])
    expect(f.sources).toEqual(['caixa'])
    expect(f.modalities).toEqual(['judicial'])
    expect(f.sort).toBe(DEFAULT_FILTERS.sort)
  })

  it('rejeita números negativos, inválidos ou fora do limite', () => {
    const f = parseFilters(new URLSearchParams('min=-5&max=abc&desconto=500&praca=7'))
    expect(f.priceMin).toBeNull()
    expect(f.priceMax).toBeNull()
    expect(f.minDiscount).toBeNull()
    expect(f.roundWithinDays).toBe(7)
  })

  it('converte o desconto de porcentagem para fração', () => {
    expect(parseFilters(new URLSearchParams('desconto=30')).minDiscount).toBeCloseTo(0.3)
  })
})

describe('cidade pelo formato', () => {
  it('aceita nomes com acento, espaço, hífen e apóstrofo', () => {
    for (const c of ['São José dos Pinhais', 'Foz do Iguaçu', "Pérola d'Oeste", 'Guaíra']) {
      expect(parseFilters(new URLSearchParams({ cidade: c })).city).toBe(c)
    }
  })
  it('recusa símbolos, números e textos longos', () => {
    for (const c of ["Curitiba'; drop table lots;--", 'Cidade1', 'A', 'x'.repeat(90)]) {
      expect(parseFilters(new URLSearchParams({ cidade: c })).city).toBeNull()
    }
  })
})

describe('parsePage', () => {
  it('aceita inteiros de 1 a 1000', () => {
    expect(parsePage(new URLSearchParams('pagina=3'))).toBe(3)
    expect(parsePage(new URLSearchParams('pagina=1000'))).toBe(1000)
  })
  it('qualquer outra coisa vira 1', () => {
    for (const v of ['0', '-2', '2.5', 'abc', '1001', '99999', '']) {
      expect(parsePage(new URLSearchParams({ pagina: v }))).toBe(1)
    }
    expect(parsePage(new URLSearchParams())).toBe(1)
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
    expect(parseFilters(serializeFilters(f))).toEqual(f)
  })

  it('não grava os valores padrão na URL', () => {
    expect(serializeFilters(DEFAULT_FILTERS).toString()).toBe('')
  })
})
