import { useId, type ReactNode } from 'react'
import { MODALITIES, PROPERTY_TYPES, type LotFilters } from '@/lib/filters'
import { modalityLabel, propertyTypeLabel } from '@/lib/format'
import type { Source } from '@/data/types'
import { DISCOUNT_STEPS, PRICE_STEPS, ROUND_WINDOWS, priceStepLabel } from './options'

interface Props {
  filters: LotFilters
  cities: string[]
  sources: Source[]
  onChange: (next: LotFilters) => void
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <div role="group" aria-labelledby={id} className="border-b border-line py-5 first:pt-0 last:border-0">
      <p id={id} className="mb-3 text-[13px] font-semibold text-ivory">{title}</p>
      {children}
    </div>
  )
}

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
}

/** Filtros da busca. Cada mudança atualiza a URL na hora, então a busca pode ser compartilhada. */
export function FilterPanel({ filters, cities, sources, onChange }: Props) {
  const id = useId()
  const set = (patch: Partial<LotFilters>) => onChange({ ...filters, ...patch })

  return (
    <div>
      <Group title="Cidade">
        <label htmlFor={`${id}-city`} className="sr-only">Cidade</label>
        <select
          id={`${id}-city`}
          className="field"
          value={filters.city ?? ''}
          onChange={(e) => set({ city: e.target.value || null })}
        >
          <option value="">Todo o Paraná</option>
          {cities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </Group>

      <Group title="Tipo de imóvel">
        <div className="flex flex-wrap gap-2">
          {PROPERTY_TYPES.map((t) => (
            <label key={t} className="chip relative">
              <input
                type="checkbox"
                checked={filters.types.includes(t)}
                onChange={() => set({ types: toggle(filters.types, t) })}
              />
              {propertyTypeLabel[t]}
            </label>
          ))}
        </div>
      </Group>

      <Group title="Faixa de preço">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor={`${id}-min`} className="mb-1.5 block text-[13px] text-warm-gray">Mínimo</label>
            <select
              id={`${id}-min`}
              className="field"
              value={filters.priceMin ?? ''}
              onChange={(e) => set({ priceMin: e.target.value ? Number(e.target.value) : null })}
            >
              <option value="">Qualquer</option>
              {PRICE_STEPS.map((v) => (
                <option key={v} value={v}>{priceStepLabel(v)}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${id}-max`} className="mb-1.5 block text-[13px] text-warm-gray">Máximo</label>
            <select
              id={`${id}-max`}
              className="field"
              value={filters.priceMax ?? ''}
              onChange={(e) => set({ priceMax: e.target.value ? Number(e.target.value) : null })}
            >
              <option value="">Qualquer</option>
              {PRICE_STEPS.map((v) => (
                <option key={v} value={v}>{priceStepLabel(v)}</option>
              ))}
            </select>
          </div>
        </div>
      </Group>

      <Group title="Desconto mínimo">
        <div className="flex flex-wrap gap-2">
          <button type="button" className="chip" aria-pressed={filters.minDiscount === null} onClick={() => set({ minDiscount: null })}>
            Qualquer
          </button>
          {DISCOUNT_STEPS.map((pct) => (
            <button
              key={pct}
              type="button"
              className="chip"
              aria-pressed={filters.minDiscount !== null && Math.round(filters.minDiscount * 100) === pct}
              onClick={() => set({ minDiscount: pct / 100 })}
            >
              {pct}%
            </button>
          ))}
        </div>
      </Group>

      <Group title="Data da praça">
        <div className="flex flex-wrap gap-2">
          <button type="button" className="chip" aria-pressed={filters.roundWithinDays === null} onClick={() => set({ roundWithinDays: null })}>
            Qualquer
          </button>
          {ROUND_WINDOWS.map((w) => (
            <button
              key={w.days}
              type="button"
              className="chip"
              aria-pressed={filters.roundWithinDays === w.days}
              onClick={() => set({ roundWithinDays: w.days })}
            >
              {w.label}
            </button>
          ))}
        </div>
      </Group>

      <Group title="Modalidade">
        <div className="flex flex-wrap gap-2">
          {MODALITIES.map((m) => (
            <label key={m} className="chip relative">
              <input
                type="checkbox"
                checked={filters.modalities.includes(m)}
                onChange={() => set({ modalities: toggle(filters.modalities, m) })}
              />
              {modalityLabel[m]}
            </label>
          ))}
        </div>
      </Group>

      <Group title="Pagamento">
        <div className="flex flex-wrap gap-2">
          <label className="chip relative">
            <input type="checkbox" checked={filters.financing} onChange={(e) => set({ financing: e.target.checked })} />
            Aceita financiamento
          </label>
          <label className="chip relative">
            <input type="checkbox" checked={filters.fgts} onChange={(e) => set({ fgts: e.target.checked })} />
            Aceita FGTS
          </label>
        </div>
      </Group>

      <Group title="Fonte">
        <div className="flex flex-wrap gap-2">
          {sources.map((s) => (
            <label key={s.id} className="chip relative">
              <input
                type="checkbox"
                checked={filters.sources.includes(s.id)}
                onChange={() => set({ sources: toggle(filters.sources, s.id) })}
              />
              {s.name}
            </label>
          ))}
        </div>
      </Group>
    </div>
  )
}
