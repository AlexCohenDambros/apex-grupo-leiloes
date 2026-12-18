import type { Modality, PropertyType } from '@/data/types'

export const PROPERTY_TYPES: PropertyType[] = [
  'apartamento', 'casa', 'sobrado', 'terreno', 'sala-comercial', 'galpao', 'area-rural', 'outro',
]
export const MODALITIES: Modality[] = ['judicial', 'extrajudicial', 'venda-direta', 'licitacao-aberta']

/**
 * Tipo vindo do banco. Um valor que o site ainda não conhece (o banco ganhou um tipo novo
 * antes do site) vira 'outro', em vez de quebrar a tela que procura rótulo e ícone.
 */
export function toPropertyType(value: unknown): PropertyType {
  return PROPERTY_TYPES.find((t) => t === value) ?? 'outro'
}

export const SORTS = {
  'preco-asc': 'Menor preço',
  'preco-desc': 'Maior preço',
  'desconto-desc': 'Maior desconto',
  'praca-asc': 'Praça mais próxima',
  'area-desc': 'Maior área',
  'm2-asc': 'Menor preço por m²',
  'recentes': 'Mais recentes',
} as const

export type SortKey = keyof typeof SORTS

export interface LotFilters {
  city: string | null
  types: PropertyType[]
  priceMin: number | null
  priceMax: number | null
  modalities: Modality[]
  /** Fração de 0 a 1. */
  minDiscount: number | null
  /** Só lotes com praça nos próximos N dias. */
  roundWithinDays: number | null
  financing: boolean
  fgts: boolean
  sources: string[]
  sort: SortKey
}

export const DEFAULT_FILTERS: LotFilters = {
  city: null,
  types: [],
  priceMin: null,
  priceMax: null,
  modalities: [],
  minDiscount: null,
  roundWithinDays: null,
  financing: false,
  fgts: false,
  sources: [],
  sort: 'preco-asc',
}

/** Cidade: letras, espaços, ponto, hífen e apóstrofo (o banco compara por igualdade, nunca monta SQL). */
const CITY_RE = /^\p{L}[\p{L} .'’-]{1,79}$/u
/** Identificador de fonte, como "caixa" ou "mega". */
const SOURCE_RE = /^[a-z0-9-]{2,40}$/
const MAX_SOURCES = 10

/**
 * Lê os filtros da URL aceitando só valores válidos.
 * Listas fechadas (tipo, modalidade, ordem) são conferidas contra a lista; cidade e fonte,
 * que vêm do banco, são conferidas pelo formato. O resto é descartado, nunca repassado.
 */
export function parseFilters(params: URLSearchParams): LotFilters {
  const list = <T extends string>(key: string, allowed: readonly T[]): T[] =>
    [...new Set((params.get(key) ?? '').split(','))].filter((v): v is T => (allowed as readonly string[]).includes(v))

  const num = (key: string, max: number): number | null => {
    const raw = params.get(key)
    if (raw === null || raw.trim() === '') return null
    const n = Number(raw)
    return Number.isFinite(n) && n >= 0 && n <= max ? n : null
  }

  const city = params.get('cidade')?.trim() ?? ''
  const sort = params.get('ordem')
  const discountPct = num('desconto', 95)
  const sources = [...new Set((params.get('fonte') ?? '').split(','))].filter((v) => SOURCE_RE.test(v)).slice(0, MAX_SOURCES)

  return {
    city: CITY_RE.test(city) ? city : null,
    types: list('tipo', PROPERTY_TYPES),
    priceMin: num('min', 1e9),
    priceMax: num('max', 1e9),
    modalities: list('modalidade', MODALITIES),
    minDiscount: discountPct === null ? null : discountPct / 100,
    roundWithinDays: num('praca', 90),
    financing: params.get('financiamento') === '1',
    fgts: params.get('fgts') === '1',
    sources,
    sort: sort && sort in SORTS ? (sort as SortKey) : DEFAULT_FILTERS.sort,
  }
}

export const MAX_PAGE = 1000

/** Página da busca (?pagina=N): inteiro de 1 a 1000; qualquer outra coisa vira 1. */
export function parsePage(params: URLSearchParams): number {
  const raw = params.get('pagina')
  if (!raw || !/^\d{1,4}$/.test(raw)) return 1
  const n = Number(raw)
  return n >= 1 && n <= MAX_PAGE ? n : 1
}

export function serializeFilters(f: LotFilters): URLSearchParams {
  const p = new URLSearchParams()
  if (f.city) p.set('cidade', f.city)
  if (f.types.length) p.set('tipo', f.types.join(','))
  if (f.priceMin !== null) p.set('min', String(f.priceMin))
  if (f.priceMax !== null) p.set('max', String(f.priceMax))
  if (f.modalities.length) p.set('modalidade', f.modalities.join(','))
  if (f.minDiscount !== null) p.set('desconto', String(Math.round(f.minDiscount * 100)))
  if (f.roundWithinDays !== null) p.set('praca', String(f.roundWithinDays))
  if (f.financing) p.set('financiamento', '1')
  if (f.fgts) p.set('fgts', '1')
  if (f.sources.length) p.set('fonte', f.sources.join(','))
  if (f.sort !== DEFAULT_FILTERS.sort) p.set('ordem', f.sort)
  return p
}

export function countActiveFilters(f: LotFilters): number {
  return (
    (f.city ? 1 : 0) +
    f.types.length +
    (f.priceMin !== null ? 1 : 0) +
    (f.priceMax !== null ? 1 : 0) +
    f.modalities.length +
    (f.minDiscount !== null ? 1 : 0) +
    (f.roundWithinDays !== null ? 1 : 0) +
    (f.financing ? 1 : 0) +
    (f.fgts ? 1 : 0) +
    f.sources.length
  )
}
