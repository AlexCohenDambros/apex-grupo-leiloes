import { useId, useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router'
import { SearchX, SlidersHorizontal, X } from 'lucide-react'
import { FilterPanel } from '@/components/search/FilterPanel'
import { LotCard } from '@/components/lot/LotCard'
import { priceStepLabel } from '@/components/search/options'
import { listActiveSources, listCities, searchLots } from '@/data/repository'
import {
  DEFAULT_FILTERS,
  SORTS,
  countActiveFilters,
  parseFilters,
  serializeFilters,
  type LotFilters,
  type SortKey,
} from '@/lib/filters'
import { modalityLabel, propertyTypeLabel } from '@/lib/format'
import { useNow } from '@/lib/useNow'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

/** Chips removíveis dos filtros ativos. */
function activeChips(f: LotFilters, sourceName: (id: string) => string) {
  const chips: { key: string; label: string; remove: Partial<LotFilters> }[] = []
  if (f.city) chips.push({ key: 'city', label: f.city, remove: { city: null } })
  for (const t of f.types)
    chips.push({ key: `t-${t}`, label: propertyTypeLabel[t], remove: { types: f.types.filter((x) => x !== t) } })
  if (f.priceMin !== null) chips.push({ key: 'min', label: `A partir de ${priceStepLabel(f.priceMin)}`, remove: { priceMin: null } })
  if (f.priceMax !== null) chips.push({ key: 'max', label: `Até ${priceStepLabel(f.priceMax)}`, remove: { priceMax: null } })
  for (const m of f.modalities)
    chips.push({ key: `m-${m}`, label: modalityLabel[m], remove: { modalities: f.modalities.filter((x) => x !== m) } })
  if (f.minDiscount !== null)
    chips.push({ key: 'disc', label: `Desconto de ${Math.round(f.minDiscount * 100)}% ou mais`, remove: { minDiscount: null } })
  if (f.roundWithinDays !== null)
    chips.push({ key: 'round', label: `Praça em até ${f.roundWithinDays} dias`, remove: { roundWithinDays: null } })
  if (f.financing) chips.push({ key: 'fin', label: 'Aceita financiamento', remove: { financing: false } })
  if (f.fgts) chips.push({ key: 'fgts', label: 'Aceita FGTS', remove: { fgts: false } })
  for (const s of f.sources)
    chips.push({ key: `s-${s}`, label: sourceName(s), remove: { sources: f.sources.filter((x) => x !== s) } })
  return chips
}

export default function SearchPage() {
  useDocumentTitle('Busca de imóveis')
  const [params, setParams] = useSearchParams()
  const now = useNow()
  const sortId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)

  const sources = listActiveSources()
  const cities = useMemo(() => listCities(), [])
  const filters = useMemo(
    () => parseFilters(params, sources.map((s) => s.id), cities),
    [params, sources, cities],
  )
  const results = useMemo(() => searchLots(filters, now), [filters, now])
  const activeCount = countActiveFilters(filters)
  const sourceName = (id: string) => sources.find((s) => s.id === id)?.name ?? id
  const chips = activeChips(filters, sourceName)

  const update = (next: LotFilters) => setParams(serializeFilters(next), { replace: true, preventScrollReset: true })
  const clear = () => update({ ...DEFAULT_FILTERS, sort: filters.sort })

  const heading = filters.city ? `Imóveis em leilão em ${filters.city}` : 'Imóveis em leilão no Paraná'
  const countLabel = `${results.length} ${results.length === 1 ? 'imóvel' : 'imóveis'}`

  return (
    <div className="wrap pt-[calc(var(--nav-h)+40px)] pb-24 lg:pt-[calc(var(--nav-h)+56px)]">
      <header className="flex flex-col gap-6 border-b border-line pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-[clamp(28px,3.2vw,42px)] leading-tight font-medium tracking-[-0.015em]">{heading}</h1>
          <p className="mt-2 text-[15px] text-warm-gray" aria-live="polite">
            <span className="tnum font-medium text-ivory">{countLabel}</span> abertos, com preço na praça vigente
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <button
            type="button"
            className="btn btn-secondary lg:hidden"
            onClick={() => dialogRef.current?.showModal()}
            aria-haspopup="dialog"
          >
            <SlidersHorizontal size={17} aria-hidden="true" />
            Filtros{activeCount > 0 && <span className="tnum">({activeCount})</span>}
          </button>
          <div className="min-w-[180px] flex-1 md:w-[220px] md:flex-none">
            <label htmlFor={sortId} className="mb-1.5 block text-[13px] text-warm-gray">Ordenar por</label>
            <select
              id={sortId}
              className="field"
              value={filters.sort}
              onChange={(e) => update({ ...filters, sort: e.target.value as SortKey })}
            >
              {Object.entries(SORTS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>
        </div>
      </header>

      {chips.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-2" aria-label="Filtros ativos">
          {chips.map((c) => (
            <button
              key={c.key}
              type="button"
              className="chip"
              aria-pressed="true"
              aria-label={`Remover filtro: ${c.label}`}
              onClick={() => update({ ...filters, ...c.remove })}
            >
              {c.label}
              <X size={14} aria-hidden="true" />
            </button>
          ))}
          <button type="button" onClick={clear} className="link-draw ml-2 text-[14px] font-medium text-gold">
            Limpar filtros
          </button>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block" aria-label="Filtros">
          <div className="sticky top-[calc(var(--nav-h)+24px)] max-h-[calc(100svh-var(--nav-h)-48px)] overflow-y-auto pr-2">
            <FilterPanel filters={filters} cities={cities} sources={sources} onChange={update} />
          </div>
        </aside>

        <section className="min-w-0 lg:col-span-9" aria-label="Resultados">
          {results.length > 0 ? (
            <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 2xl:grid-cols-3">
              {results.map((v) => (
                <li key={v.lot.id} className="flex flex-col [&>article]:flex-1">
                  <LotCard view={v} now={now} headingLevel="h2" />
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-start rounded-md border border-dashed border-line px-8 py-16 md:items-center md:text-center">
              <SearchX size={36} strokeWidth={1.25} className="text-gold" aria-hidden="true" />
              <h2 className="mt-5 text-[22px] font-medium">Nenhum imóvel com esses filtros</h2>
              <p className="mt-2 max-w-md text-[15px] text-warm-gray">
                Tire um filtro ou amplie a faixa de preço. Novos lotes entram a cada coleta diária.
              </p>
              <button type="button" onClick={clear} className="btn btn-secondary mt-6">
                Limpar filtros
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Gaveta de filtros no celular, de baixo para cima */}
      <dialog
        ref={dialogRef}
        aria-label="Filtros"
        className="m-0 mt-auto max-h-[88svh] w-full max-w-none overflow-hidden rounded-t-xl border border-line bg-apex-black p-0 text-ivory backdrop:bg-black/70 lg:hidden"
        onClick={(e) => e.target === dialogRef.current && dialogRef.current?.close()}
      >
        <div className="flex max-h-[88svh] flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <p className="font-display text-lg font-medium text-apex-white">Filtros</p>
            <button
              type="button"
              className="btn btn-secondary btn-sm !px-0 w-11"
              aria-label="Fechar filtros"
              onClick={() => dialogRef.current?.close()}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-5">
            <FilterPanel filters={filters} cities={cities} sources={sources} onChange={update} />
          </div>
          <div className="flex gap-3 border-t border-line px-5 py-4">
            <button type="button" className="btn btn-secondary flex-1" onClick={clear}>Limpar</button>
            <button type="button" className="btn btn-primary flex-[2]" onClick={() => dialogRef.current?.close()}>
              Ver {countLabel}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  )
}
