import type { Lot, LotHistoryEntry, LotRound, Modality, Occupancy, PropertyType, RiskFlag } from './types'
import { at } from './mock-time'

/**
 * Lotes FICTÍCIOS para o protótipo visual. Nenhum destes imóveis existe:
 * ruas e bairros são reais (sem número), mas valores, datas e lotes são inventados.
 */

interface Spec {
  id: string
  source: 'caixa' | 'nakakogue' | 'mega'
  also?: ('caixa' | 'nakakogue' | 'mega')[]
  title: string
  type: PropertyType
  city: string
  district: string
  street: string
  priv?: number
  total?: number
  beds?: number
  spots?: number
  modality: Modality
  consignor: string
  appraisal: number | null
  direct?: number
  /** [número, dias a partir de hoje, hora, valor mínimo] */
  rounds?: [1 | 2, number, number, number][]
  bid?: number
  status?: Lot['status']
  financing?: boolean
  fgts?: boolean
  occupancy?: Occupancy
  risks?: RiskFlag[]
  seenDaysAgo?: number
  history?: LotHistoryEntry[]
}

const sourceBase: Record<Spec['source'], string> = {
  caixa: 'https://venda-imoveis.caixa.gov.br/sistema/detalhe-imovel.asp?hdnimovel=',
  nakakogue: 'https://www.nakakogueleiloes.com.br/lote/',
  mega: 'https://www.megaleiloes.com.br/imoveis/',
}

// ---------- Lotes gerados (sempre os mesmos), para a busca ter várias páginas ----------

/** Gerador pseudoaleatório com semente fixa: o mesmo conjunto em toda execução. */
function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const CITIES: { city: string; m2: number; districts: string[] }[] = [
  { city: 'Curitiba', m2: 7600, districts: ['Bigorrilho', 'Rebouças', 'Capão Raso', 'Pinheirinho', 'Xaxim', 'Hauer', 'Bacacheri', 'Cajuru', 'Centro', 'Boqueirão'] },
  { city: 'Londrina', m2: 6100, districts: ['Jardim Higienópolis', 'Cinco Conjuntos', 'Jardim Bandeirantes', 'Centro'] },
  { city: 'Maringá', m2: 6500, districts: ['Zona 7', 'Vila Morangueira', 'Jardim Alvorada', 'Centro'] },
  { city: 'Ponta Grossa', m2: 4300, districts: ['Nova Rússia', 'Oficinas', 'Uvaranas', 'Centro'] },
  { city: 'Cascavel', m2: 4800, districts: ['Cancelli', 'Country', 'Centro'] },
  { city: 'São José dos Pinhais', m2: 5200, districts: ['Cidade Jardim', 'Centro', 'Afonso Pena'] },
  { city: 'Foz do Iguaçu', m2: 4600, districts: ['Jardim Central', 'Centro', 'Vila A'] },
  { city: 'Colombo', m2: 3900, districts: ['Guaraituba', 'Maracanã'] },
  { city: 'Araucária', m2: 4100, districts: ['Costeira', 'Centro'] },
]
const STREETS = ['Rua Paraná', 'Avenida Brasil', 'Rua Santos Dumont', 'Rua Tiradentes', 'Rua Sete de Setembro', 'Rua Rio Grande do Sul']
const TYPES: [PropertyType, number][] = [
  ['apartamento', 0.36], ['casa', 0.3], ['sobrado', 0.08], ['terreno', 0.12], ['sala-comercial', 0.08], ['galpao', 0.04], ['area-rural', 0.02],
]
const TYPE_TITLE: Record<PropertyType, string> = {
  apartamento: 'Apartamento', casa: 'Casa', sobrado: 'Sobrado', terreno: 'Terreno',
  'sala-comercial': 'Sala comercial', galpao: 'Galpão', 'area-rural': 'Área rural', outro: 'Imóvel',
}
const HOURS = [10, 11, 13, 14, 15]

function generatedSpecs(count: number): Spec[] {
  const rnd = mulberry32(20261211)
  const pick = <T,>(list: readonly T[]): T => list[Math.floor(rnd() * list.length)] as T
  const between = (min: number, max: number) => min + rnd() * (max - min)
  const int = (min: number, max: number) => Math.floor(between(min, max + 1))
  const round1000 = (v: number) => Math.round(v / 1000) * 1000
  const counters = { caixa: 8520000, mega: 43010, nakakogue: 21300 }
  const prefix = { caixa: 'cx', mega: 'mg', nakakogue: 'nk' } as const

  const out: Spec[] = []
  for (let i = 0; i < count; i++) {
    const source = pick(['caixa', 'caixa', 'mega', 'mega', 'nakakogue'] as const)
    counters[source] += int(7, 400)
    const place = pick(CITIES)
    const district = pick(place.districts)
    let r = rnd()
    const type = TYPES.find(([, w]) => (r -= w) < 0)?.[0] ?? 'casa'

    const residential = type === 'apartamento' || type === 'casa' || type === 'sobrado'
    const priv = type === 'terreno' || type === 'area-rural' ? undefined
      : type === 'galpao' ? int(400, 1800)
      : type === 'sala-comercial' ? int(28, 120)
      : type === 'apartamento' ? int(42, 140) : int(70, 220)
    const total = type === 'terreno' ? int(250, 900) : type === 'area-rural' ? int(50000, 300000)
      : priv ? Math.round(priv * between(1.1, 2.4)) : undefined
    const beds = residential ? int(1, 4) : undefined
    const spots = residential || type === 'sala-comercial' ? int(0, 2) : undefined
    const area = priv ?? total ?? 100
    const m2 = type === 'area-rural' ? 9 : type === 'terreno' ? place.m2 * 0.35 : place.m2
    const appraisal = round1000(area * m2 * between(0.8, 1.25))

    const modality: Modality =
      source === 'caixa' ? (rnd() < 0.55 ? 'venda-direta' : 'extrajudicial')
      : source === 'nakakogue' ? (rnd() < 0.8 ? 'judicial' : 'extrajudicial')
      : rnd() < 0.7 ? 'extrajudicial' : 'judicial'
    const consignor =
      modality === 'judicial' ? `${int(1, 6)}ª Vara Cível de ${place.city}`
      : source === 'caixa' ? 'Caixa' : pick(['Itaú', 'Santander', 'Bradesco', 'Banco do Brasil'])

    const spec: Spec = {
      id: `${prefix[source]}-${counters[source]}`,
      source,
      title: beds ? `${TYPE_TITLE[type]} com ${beds} ${beds === 1 ? 'quarto' : 'quartos'}, ${district}` : `${TYPE_TITLE[type]}, ${district}`,
      type,
      city: place.city,
      district,
      street: pick(STREETS),
      priv,
      total,
      beds,
      spots,
      modality,
      consignor,
      appraisal,
      financing: source === 'caixa' || rnd() < 0.35,
      fgts: source === 'caixa' && residential,
      occupancy: rnd() < 0.28 ? 'ocupado' : rnd() < 0.5 ? 'desocupado' : 'nao-informado',
      seenDaysAgo: int(0, 20),
    }
    if (spec.occupancy === 'ocupado') spec.risks = ['ocupado']
    if (modality === 'judicial' && rnd() < 0.2) spec.risks = [...(spec.risks ?? []), pick(['parte-ideal', 'direitos'] as const)]

    if (modality === 'venda-direta') {
      spec.direct = round1000(appraisal * between(0.52, 0.78))
    } else {
      const day1 = int(-8, 20)
      const hour = pick(HOURS)
      const first = modality === 'judicial' ? appraisal : round1000(appraisal * between(0.92, 1.0))
      spec.rounds = [[1, day1, hour, first], [2, day1 + 7, hour, round1000(appraisal * between(0.5, 0.66))]]
    }
    out.push(spec)
  }
  return out
}


const specs: Spec[] = [
  {
    id: 'mg-41872', source: 'mega', title: 'Apartamento com 3 quartos no Batel',
    type: 'apartamento', city: 'Curitiba', district: 'Batel', street: 'Alameda Dom Pedro II',
    priv: 132, total: 180, beds: 3, spots: 2, modality: 'extrajudicial', consignor: 'Itaú',
    appraisal: 1240000, rounds: [[1, 2, 11, 1180000], [2, 9, 11, 790000]], financing: true,
    occupancy: 'desocupado', seenDaysAgo: 4,
  },
  {
    id: 'nk-20931', source: 'nakakogue', title: 'Apartamento com 3 quartos no Água Verde',
    type: 'apartamento', city: 'Curitiba', district: 'Água Verde', street: 'Rua Brasílio Itiberê',
    priv: 86, total: 112, beds: 3, spots: 2, modality: 'judicial', consignor: '1ª Vara Cível de Curitiba',
    appraisal: 640000, rounds: [[1, -2, 14, 640000], [2, 4, 14, 384000]], occupancy: 'desocupado',
    seenDaysAgo: 12,
    history: [{ at: at(-2, 15), field: 'preco', previous: 'R$ 640.000', next: 'R$ 384.000' }],
  },
  {
    id: 'cx-8444401', source: 'caixa', title: 'Apartamento com 2 quartos na Cidade Industrial',
    type: 'apartamento', city: 'Curitiba', district: 'Cidade Industrial', street: 'Rua Eduardo Sprada',
    priv: 48, total: 51, beds: 2, spots: 1, modality: 'venda-direta', consignor: 'Caixa',
    appraisal: 198000, direct: 121500, financing: true, fgts: true, occupancy: 'ocupado',
    risks: ['ocupado'], seenDaysAgo: 1,
  },
  {
    id: 'mg-41990', source: 'mega', title: 'Sobrado com 3 quartos no Afonso Pena',
    type: 'sobrado', city: 'São José dos Pinhais', district: 'Afonso Pena', street: 'Rua Joinville',
    priv: 118, total: 140, beds: 3, spots: 2, modality: 'extrajudicial', consignor: 'Santander',
    appraisal: 505000, rounds: [[1, -6, 10, 520000], [2, 1, 10, 318000]], occupancy: 'ocupado',
    risks: ['ocupado'], seenDaysAgo: 9,
    history: [{ at: at(-6, 11), field: 'preco', previous: 'R$ 520.000', next: 'R$ 318.000' }],
  },
  {
    id: 'mg-42015', source: 'mega', also: ['caixa'], title: 'Apartamento com 3 quartos na Gleba Palhano',
    type: 'apartamento', city: 'Londrina', district: 'Gleba Palhano', street: 'Rua Ulrico Zuinglio',
    priv: 74, total: 96, beds: 3, spots: 1, modality: 'extrajudicial', consignor: 'Caixa',
    appraisal: 402000, rounds: [[1, 6, 10, 402000], [2, 20, 10, 251000]], financing: true, fgts: true,
    occupancy: 'desocupado', seenDaysAgo: 3,
  },
  {
    id: 'cx-8451230', source: 'caixa', title: 'Casa com 2 quartos no Sítio Cercado',
    type: 'casa', city: 'Curitiba', district: 'Sítio Cercado', street: 'Rua Izaac Ferreira da Cruz',
    priv: 62, total: 150, beds: 2, spots: 1, modality: 'licitacao-aberta', consignor: 'Caixa',
    appraisal: 176000, rounds: [[1, 5, 10, 142000]], financing: true, fgts: true,
    occupancy: 'desocupado', seenDaysAgo: 2,
  },
  {
    id: 'nk-21044', source: 'nakakogue', title: 'Parte ideal de casa na Zona 7',
    type: 'casa', city: 'Maringá', district: 'Zona 7', street: 'Avenida Colombo',
    priv: 140, total: 360, beds: 3, spots: 2, modality: 'judicial', consignor: '2ª Vara Cível de Maringá',
    appraisal: 345000, rounds: [[1, 12, 14, 345000], [2, 19, 14, 207000]], occupancy: 'nao-informado',
    risks: ['parte-ideal'], seenDaysAgo: 6,
  },
  {
    id: 'cx-8460087', source: 'caixa', title: 'Casa com 2 quartos em Uvaranas',
    type: 'casa', city: 'Ponta Grossa', district: 'Uvaranas', street: 'Rua Carlos Cavalcanti',
    priv: 54, total: 200, beds: 2, spots: 1, modality: 'venda-direta', consignor: 'Caixa',
    appraisal: 165000, direct: 98900, financing: true, fgts: true, occupancy: 'ocupado',
    risks: ['ocupado'], seenDaysAgo: 15,
  },
  {
    id: 'mg-42102', source: 'mega', title: 'Sala comercial no Centro de Cascavel',
    type: 'sala-comercial', city: 'Cascavel', district: 'Centro', street: 'Rua Paraná',
    priv: 38, total: 45, spots: 1, modality: 'extrajudicial', consignor: 'Sicoob',
    appraisal: 230000, rounds: [[1, 3, 15, 210000], [2, 10, 15, 126000]], occupancy: 'desocupado',
    seenDaysAgo: 5,
  },
  {
    id: 'nk-20877', source: 'nakakogue', title: 'Galpão industrial na Cidade Industrial',
    type: 'galpao', city: 'Curitiba', district: 'Cidade Industrial', street: 'Rua João Bettega',
    priv: 1200, total: 2400, modality: 'judicial', consignor: 'Justiça do Trabalho, 9ª Vara de Curitiba',
    appraisal: 3900000, rounds: [[1, -1, 13, 3900000], [2, 6, 13, 1950000]], occupancy: 'desocupado',
    seenDaysAgo: 20,
    history: [{ at: at(-1, 14), field: 'preco', previous: 'R$ 3.900.000', next: 'R$ 1.950.000' }],
  },
  {
    id: 'cx-8472911', source: 'caixa', title: 'Apartamento com 2 quartos na Vila A',
    type: 'apartamento', city: 'Foz do Iguaçu', district: 'Vila A', street: 'Avenida Paraná',
    priv: 58, total: 70, beds: 2, spots: 1, modality: 'venda-direta', consignor: 'Caixa',
    appraisal: 189000, direct: 132300, financing: true, fgts: true, occupancy: 'desocupado',
    seenDaysAgo: 7,
  },
  {
    id: 'mg-42210', source: 'mega', title: 'Apartamento com 2 quartos no Portão',
    type: 'apartamento', city: 'Curitiba', district: 'Portão', street: 'Rua Carlos Klemtz',
    priv: 64, total: 82, beds: 2, spots: 1, modality: 'extrajudicial', consignor: 'Bradesco',
    appraisal: 470000, rounds: [[1, 1, 10, 455000], [2, 8, 10, 287000]], financing: true,
    occupancy: 'desocupado', seenDaysAgo: 0,
  },
  {
    id: 'nk-21102', source: 'nakakogue', title: 'Terreno de 480 m² no Maracanã',
    type: 'terreno', city: 'Colombo', district: 'Maracanã', street: 'Rua Ignácio Pinto',
    total: 480, modality: 'judicial', consignor: 'Vara Cível de Colombo',
    appraisal: 180000, rounds: [[1, 15, 14, 180000], [2, 22, 14, 90000]], occupancy: 'nao-informado',
    risks: ['area-inedificavel'], seenDaysAgo: 2,
  },
  {
    id: 'cx-8480145', source: 'caixa', title: 'Casa com 2 quartos na Costeira',
    type: 'casa', city: 'Araucária', district: 'Costeira', street: 'Rua Iguaçu',
    priv: 70, total: 250, beds: 2, spots: 2, modality: 'licitacao-aberta', consignor: 'Caixa',
    appraisal: 212000, rounds: [[1, 8, 10, 154000]], financing: true, fgts: true,
    occupancy: 'desocupado', seenDaysAgo: 4,
  },
  {
    id: 'mg-42288', source: 'mega', title: 'Área rural de 24 hectares em Guarapuava',
    type: 'area-rural', city: 'Guarapuava', district: 'Zona rural', street: 'Estrada da Palmeirinha',
    total: 242000, modality: 'extrajudicial', consignor: 'Santander',
    appraisal: 2600000, rounds: [[1, 18, 11, 2400000], [2, 25, 11, 1500000]], occupancy: 'nao-informado',
    seenDaysAgo: 8,
  },
  {
    id: 'cx-8491320', source: 'caixa', title: 'Apartamento com 2 quartos no Weissópolis',
    type: 'apartamento', city: 'Pinhais', district: 'Weissópolis', street: 'Rua Ipiranga',
    priv: 45, total: 52, beds: 2, spots: 1, modality: 'venda-direta', consignor: 'Caixa',
    appraisal: 172000, direct: 101800, financing: true, fgts: true, occupancy: 'ocupado',
    risks: ['ocupado'], seenDaysAgo: 11,
  },
  {
    id: 'nk-21150', source: 'nakakogue', title: 'Direitos sobre casa em Santa Felicidade',
    type: 'casa', city: 'Curitiba', district: 'Santa Felicidade', street: 'Via Vêneto',
    priv: 210, total: 600, beds: 4, spots: 3, modality: 'judicial', consignor: '4ª Vara Cível de Curitiba',
    appraisal: 1350000, rounds: [[1, 4, 14, 1350000], [2, 11, 14, 810000]], occupancy: 'nao-informado',
    risks: ['direitos'], seenDaysAgo: 3,
  },
  {
    id: 'mg-42301', source: 'mega', title: 'Sala comercial no Centro de Londrina',
    type: 'sala-comercial', city: 'Londrina', district: 'Centro', street: 'Avenida Higienópolis',
    priv: 52, total: 60, spots: 1, modality: 'extrajudicial', consignor: 'Itaú',
    appraisal: 335000, rounds: [[1, -4, 11, 330000], [2, 2, 11, 198000]], bid: 205000,
    occupancy: 'desocupado', seenDaysAgo: 10,
    history: [{ at: at(-4, 12), field: 'preco', previous: 'R$ 330.000', next: 'R$ 198.000' }],
  },
  {
    id: 'cx-8502276', source: 'caixa', title: 'Casa com 2 quartos no Jardim Alvorada',
    type: 'casa', city: 'Maringá', district: 'Jardim Alvorada', street: 'Avenida Pedro Taques',
    priv: 68, total: 200, beds: 2, spots: 1, modality: 'extrajudicial', consignor: 'Caixa',
    appraisal: 248000, rounds: [[1, 9, 10, 248000], [2, 23, 10, 162000]], financing: true, fgts: true,
    occupancy: 'desocupado', seenDaysAgo: 1,
  },
  {
    id: 'mg-41755', source: 'mega', title: 'Apartamento com 3 quartos no Cabral',
    type: 'apartamento', city: 'Curitiba', district: 'Cabral', street: 'Rua Ivo Leão',
    priv: 98, total: 130, beds: 3, spots: 2, modality: 'extrajudicial', consignor: 'Santander',
    appraisal: 720000, rounds: [[1, -15, 10, 720000], [2, -8, 10, 452000]], status: 'vendido',
    occupancy: 'desocupado', seenDaysAgo: 30,
    history: [{ at: at(-8, 11), field: 'status', previous: 'Aberto', next: 'Vendido' }],
  },
  {
    id: 'nk-21188', source: 'nakakogue', title: 'Terreno de 360 m² em Oficinas',
    type: 'terreno', city: 'Ponta Grossa', district: 'Oficinas', street: 'Rua Ernesto Vilela',
    total: 360, modality: 'judicial', consignor: 'Vara Cível de Ponta Grossa',
    appraisal: 120000, rounds: [[1, 5, 14, 120000], [2, 12, 14, 60000]], occupancy: 'nao-informado',
    seenDaysAgo: 2,
  },
  {
    id: 'cx-8510498', source: 'caixa', title: 'Apartamento com 2 quartos no Boqueirão',
    type: 'apartamento', city: 'Curitiba', district: 'Boqueirão', street: 'Rua Professor Nivaldo Braga',
    priv: 52, total: 60, beds: 2, spots: 1, modality: 'venda-direta', consignor: 'Caixa',
    appraisal: 238000, direct: 166600, financing: true, fgts: true, occupancy: 'desocupado',
    seenDaysAgo: 0,
  },
  {
    id: 'mg-42377', source: 'mega', title: 'Casa com 3 quartos no Neva',
    type: 'casa', city: 'Cascavel', district: 'Neva', street: 'Rua Recife',
    priv: 130, total: 360, beds: 3, spots: 2, modality: 'extrajudicial', consignor: 'Bradesco',
    appraisal: 610000, rounds: [[1, 7, 10, 610000], [2, 14, 10, 366000]], financing: true,
    occupancy: 'desocupado', seenDaysAgo: 5,
  },
  // Exemplos fixos de situação da praça: uma acontecendo hoje e uma já encerrada.
  {
    id: 'mg-42415', source: 'mega', title: 'Apartamento com 2 quartos no Cristo Rei',
    type: 'apartamento', city: 'Curitiba', district: 'Cristo Rei', street: 'Rua Itupava',
    priv: 68, total: 84, beds: 2, spots: 1, modality: 'extrajudicial', consignor: 'Bradesco',
    appraisal: 560000, rounds: [[1, -7, 9, 560000], [2, 0, 9, 336000]], financing: true,
    occupancy: 'desocupado', seenDaysAgo: 10,
  },
  {
    id: 'nk-21203', source: 'nakakogue', title: 'Casa com 3 quartos na Zona 2',
    type: 'casa', city: 'Maringá', district: 'Zona 2', street: 'Rua Pioneiro Antônio Rúbio',
    priv: 145, total: 300, beds: 3, spots: 2, modality: 'judicial', consignor: '3ª Vara Cível de Maringá',
    appraisal: 880000, rounds: [[1, -10, 14, 880000], [2, -3, 14, 528000]], occupancy: 'ocupado',
    risks: ['ocupado'], seenDaysAgo: 16,
  },
  ...generatedSpecs(40),
]

function build(s: Spec): Lot {
  const externalId = s.id.split('-')[1] ?? s.id
  const rounds: LotRound[] = (s.rounds ?? []).map(([number, days, hour, minimumValue]) => ({
    number,
    startsAt: at(days, hour),
    minimumValue,
  }))
  const lotUrl = `${sourceBase[s.source]}${externalId}`
  return {
    id: s.id,
    sourceId: s.source,
    externalId,
    lotUrl,
    alsoListedOn: (s.also ?? []).map((sourceId) => ({ sourceId, url: `${sourceBase[sourceId]}${externalId}` })),
    title: s.title,
    type: s.type,
    uf: 'PR',
    city: s.city,
    district: s.district,
    street: s.street,
    privateAreaM2: s.priv ?? null,
    totalAreaM2: s.total ?? null,
    bedrooms: s.beds ?? null,
    parkingSpots: s.spots ?? null,
    modality: s.modality,
    consignor: s.consignor,
    appraisalValue: s.appraisal,
    directSalePrice: s.direct ?? null,
    currentBid: s.bid ?? 0,
    rounds,
    status: s.status ?? 'aberto',
    acceptsFinancing: s.financing ?? false,
    acceptsFgts: s.fgts ?? false,
    occupancy: s.occupancy ?? 'nao-informado',
    riskFlags: s.risks ?? [],
    documents: [
      { kind: 'edital', url: lotUrl },
      { kind: 'matricula', url: lotUrl },
    ],
    history: s.history ?? [],
    firstSeenAt: at(-(s.seenDaysAgo ?? 0), 6, 10),
    lastSeenAt: at(0, 6, 10),
  }
}

export const mockLots: Lot[] = specs.map(build)
