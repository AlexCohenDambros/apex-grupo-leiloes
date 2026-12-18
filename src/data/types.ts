/**
 * Tipos de domínio do Apex Leilões.
 * Espelham o modelo de dados do plano (tabelas `sources`, `lots`, `lot_rounds`,
 * `lot_documents`, `lot_history`), para que a troca dos dados fictícios pelo
 * Supabase não exija mudanças nas telas.
 */

export type Uf = 'PR' | 'SC' | 'SP'

export type PropertyType =
  | 'apartamento'
  | 'casa'
  | 'sobrado'
  | 'terreno'
  | 'sala-comercial'
  | 'galpao'
  | 'area-rural'
  /** Fora dos 7 tipos (loja, prédio, vaga de garagem...). Migração 20261218000000_lots_type_outro.sql. */
  | 'outro'

/** Modalidade padronizada a partir do que cada fonte publica. */
export type Modality = 'judicial' | 'extrajudicial' | 'venda-direta' | 'licitacao-aberta'

/** Conjunto padrão de status (seção Ciclo de vida do lote). */
export type LotStatus = 'aberto' | 'suspenso' | 'vendido' | 'encerrado' | 'removido'

export type RiskFlag = 'ocupado' | 'parte-ideal' | 'direitos' | 'area-inedificavel'

export type Occupancy = 'ocupado' | 'desocupado' | 'nao-informado'

export type DocumentKind = 'edital' | 'matricula' | 'laudo'

export interface Source {
  id: string
  name: string
  baseUrl: string
  platform: string
  method: string
  /** Frequência de listagem por dia. */
  frequencyPerDay: number
  termsStatus: 'liberado' | 'pendente' | 'bloqueado'
  robotsStatus: 'liberado' | 'pendente' | 'bloqueado'
  active: boolean
  lastSuccessAt: string
  /** Métricas da última coleta (painel de saúde). */
  lastRun: {
    read: number
    added: number
    changed: number
    removed: number
    parseErrorRate: number
  }
  clicks7d: number
  health: 'ok' | 'atencao' | 'pausada'
}

export interface LotRound {
  number: 1 | 2
  /** ISO 8601 com fuso. */
  startsAt: string
  minimumValue: number
}

export interface LotDocument {
  kind: DocumentKind
  url: string
}

export interface LotHistoryEntry {
  at: string
  field: 'preco' | 'status'
  previous: string
  next: string
}

export interface Lot {
  id: string
  sourceId: string
  externalId: string
  lotUrl: string
  /** Outras fontes onde o mesmo imóvel aparece (deduplicação). */
  alsoListedOn: { sourceId: string; sourceName?: string; url: string }[]
  title: string
  type: PropertyType
  uf: Uf
  city: string
  district: string
  /** Rua sem número: o card não precisa de mais que isso. */
  street: string
  privateAreaM2: number | null
  totalAreaM2: number | null
  bedrooms: number | null
  parkingSpots: number | null
  modality: Modality
  /** Quem vende: banco, vara judicial, etc. */
  consignor: string
  appraisalValue: number | null
  /** Valor da venda direta, quando não há praças. */
  directSalePrice: number | null
  currentBid: number
  rounds: LotRound[]
  status: LotStatus
  acceptsFinancing: boolean
  acceptsFgts: boolean
  occupancy: Occupancy
  riskFlags: RiskFlag[]
  documents: LotDocument[]
  history: LotHistoryEntry[]
  firstSeenAt: string
  lastSeenAt: string
}
