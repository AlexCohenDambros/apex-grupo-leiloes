import { useId, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Search } from 'lucide-react'
import { DEFAULT_FILTERS, PROPERTY_TYPES, serializeFilters } from '@/lib/filters'
import { propertyTypeLabel } from '@/lib/format'
import type { PropertyType } from '@/data/types'
import { PRICE_STEPS, priceStepLabel } from './options'

/** Barra de busca central do hero, em grafite translúcido com desfoque. */
export function HeroSearch({ cities }: { cities: string[] }) {
  const navigate = useNavigate()
  const id = useId()
  const [city, setCity] = useState('')
  const [type, setType] = useState('')
  const [max, setMax] = useState('')

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const params = serializeFilters({
      ...DEFAULT_FILTERS,
      city: city || null,
      types: type ? [type as PropertyType] : [],
      priceMax: max ? Number(max) : null,
    })
    const qs = params.toString()
    navigate(qs ? `/busca?${qs}` : '/busca')
  }

  return (
    <form
      onSubmit={onSubmit}
      role="search"
      aria-label="Buscar imóveis"
      className="grid gap-3 rounded-md border border-white/10 bg-graphite/70 p-3 backdrop-blur-xl sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end"
    >
      <div>
        <label htmlFor={`${id}-city`} className="mb-1.5 block px-1 text-[13px] font-medium text-warm-gray">
          Cidade
        </label>
        <select id={`${id}-city`} className="field" value={city} onChange={(e) => setCity(e.target.value)}>
          <option value="">Todo o Paraná</option>
          {cities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-type`} className="mb-1.5 block px-1 text-[13px] font-medium text-warm-gray">
          Tipo de imóvel
        </label>
        <select id={`${id}-type`} className="field" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">Todos os tipos</option>
          {PROPERTY_TYPES.map((t) => (
            <option key={t} value={t}>{propertyTypeLabel[t]}</option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2 lg:col-span-1">
        <label htmlFor={`${id}-max`} className="mb-1.5 block px-1 text-[13px] font-medium text-warm-gray">
          Preço até
        </label>
        <select id={`${id}-max`} className="field" value={max} onChange={(e) => setMax(e.target.value)}>
          <option value="">Qualquer valor</option>
          {PRICE_STEPS.map((v) => (
            <option key={v} value={v}>{priceStepLabel(v)}</option>
          ))}
        </select>
      </div>
      <button type="submit" className="btn btn-primary btn-lg h-12 min-h-12 sm:col-span-2 lg:col-span-1">
        <Search size={18} strokeWidth={2} aria-hidden="true" />
        Buscar imóveis
      </button>
    </form>
  )
}
