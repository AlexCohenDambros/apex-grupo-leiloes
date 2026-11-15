import type { Lot } from '@/data/types'
import { riskExplanation, riskLabel } from '@/lib/format'
import { Tag } from '@/components/ui/Tag'

/** Etiquetas do card: condições de pagamento e sinais de risco. */
export function LotTags({ lot, max }: { lot: Lot; max?: number }) {
  const tags: { key: string; tone: 'neutral' | 'alert'; label: string; title?: string }[] = []
  for (const r of lot.riskFlags) tags.push({ key: r, tone: 'alert', label: riskLabel[r], title: riskExplanation[r] })
  if (lot.acceptsFinancing) tags.push({ key: 'fin', tone: 'neutral', label: 'Financiamento' })
  if (lot.acceptsFgts) tags.push({ key: 'fgts', tone: 'neutral', label: 'FGTS' })
  const shown = max ? tags.slice(0, max) : tags
  if (!shown.length) return null
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Condições e alertas">
      {shown.map((t) => (
        <li key={t.key}>
          <Tag tone={t.tone} title={t.title}>
            {t.label}
          </Tag>
        </li>
      ))}
    </ul>
  )
}
