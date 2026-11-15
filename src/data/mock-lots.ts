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
