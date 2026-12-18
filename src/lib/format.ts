import type { Modality, PropertyType, RiskFlag } from '@/data/types'

const TZ = 'America/Sao_Paulo'

const brl = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
})

const brlCompact = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  maximumFractionDigits: 1,
})

const integer = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

export function formatBRL(value: number | null): string {
  return value === null ? 'Sob consulta' : brl.format(value)
}

export function formatBRLCompact(value: number): string {
  return brlCompact.format(value)
}

export function formatPercent(value: number | null): string {
  return value === null ? '' : `${Math.round(value * 100)}%`
}

export function formatArea(m2: number | null): string {
  return m2 === null ? '' : `${integer.format(m2)} m²`
}

export function formatInt(n: number): string {
  return integer.format(n)
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso)
  const date = d.toLocaleDateString('pt-BR', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' })
  const time = d.toLocaleTimeString('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' })
  return `${date} às ${time}`
}

export function formatDateShort(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: TZ, day: '2-digit', month: 'short' })
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' })
}

/** "Atualizado hoje às 07:42" ou, se for de outro dia, "Atualizado em 09/12 às 07:42". */
export function updatedLabel(iso: string | null, now: Date): string {
  if (!iso) return 'Sem coleta ainda'
  const day = (d: Date) => d.toLocaleDateString('pt-BR', { timeZone: TZ })
  const d = new Date(iso)
  if (day(d) === day(now)) return `Atualizado hoje às ${formatTime(iso)}`
  const date = d.toLocaleDateString('pt-BR', { timeZone: TZ, day: '2-digit', month: '2-digit' })
  return `Atualizado em ${date} às ${formatTime(iso)}`
}

export const propertyTypeLabel: Record<PropertyType, string> = {
  apartamento: 'Apartamento',
  casa: 'Casa',
  sobrado: 'Sobrado',
  terreno: 'Terreno',
  'sala-comercial': 'Sala comercial',
  galpao: 'Galpão',
  'area-rural': 'Área rural',
  outro: 'Outro',
}

export const modalityLabel: Record<Modality, string> = {
  judicial: 'Judicial',
  extrajudicial: 'Extrajudicial',
  'venda-direta': 'Venda direta',
  'licitacao-aberta': 'Licitação aberta',
}

export const riskLabel: Record<RiskFlag, string> = {
  ocupado: 'Ocupado',
  'parte-ideal': 'Parte ideal',
  direitos: 'Direitos',
  'area-inedificavel': 'Área inedificável',
}

export const riskExplanation: Record<RiskFlag, string> = {
  ocupado: 'O imóvel está ocupado. A desocupação fica por conta de quem compra.',
  'parte-ideal': 'O lote é uma fração do imóvel, não o imóvel inteiro.',
  direitos: 'O que se vende são os direitos sobre o imóvel, não a propriedade plena.',
  'area-inedificavel': 'Parte da área não pode receber construção.',
}

/** "Apartamento · 66 m² · 2 qts · 1 vaga" */
export function summaryLine(parts: {
  type: PropertyType
  areaM2: number | null
  bedrooms: number | null
  parkingSpots: number | null
}): string {
  const out: string[] = [propertyTypeLabel[parts.type]]
  if (parts.areaM2) out.push(formatArea(parts.areaM2))
  if (parts.bedrooms) out.push(`${parts.bedrooms} ${parts.bedrooms === 1 ? 'qto' : 'qts'}`)
  if (parts.parkingSpots) out.push(`${parts.parkingSpots} ${parts.parkingSpots === 1 ? 'vaga' : 'vagas'}`)
  return out.join(' · ')
}
