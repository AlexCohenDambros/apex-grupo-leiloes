import { useMemo } from 'react'
import { Link } from 'react-router'
import { ArrowRight, Search } from 'lucide-react'
import { HeroSearch } from '@/components/search/HeroSearch'
import { Screen } from '@/components/layout/Screen'
import { LotCard } from '@/components/lot/LotCard'
import { repository } from '@/data/repository'
import { DEFAULT_FILTERS, PROPERTY_TYPES, type LotFilters } from '@/lib/filters'
import { useQuery } from '@/lib/useQuery'
import { formatBRL, propertyTypeLabel, updatedLabel } from '@/lib/format'
import { LotGridSkeleton } from '@/components/lot/LotGridSkeleton'
import { LoadError } from '@/components/ui/LoadError'
import { useNow } from '@/lib/useNow'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { publicSrcSet, publicUrl } from '@/lib/basePath'

const WEEK_FILTERS: LotFilters = { ...DEFAULT_FILTERS, roundWithinDays: 7, sort: 'praca-asc' }

export default function HomePage() {
  useDocumentTitle('')
  const now = useNow()
  const { data: stats } = useQuery('stats', (signal) => repository.getStats(signal), { ttlMs: 120_000 })
  const { data: options } = useQuery('filter-options', (signal) => repository.getFilterOptions(signal), { ttlMs: 300_000 })
  const { data: health } = useQuery('source-health', (signal) => repository.getSourceHealth(signal), { ttlMs: 300_000 })
  // Só os 3 primeiros da semana; o total vem junto, na mesma chamada.
  const { data: week, error: weekError, reload: reloadWeek } = useQuery('home-week', (signal) =>
    repository.searchLots(WEEK_FILTERS, 1, 3, signal),
  )
  const cities = options?.cities ?? []
  const sources = useMemo(() => (health ?? []).filter((s) => s.active), [health])

  return (
    <>
      {/* ---------- Hero: primeira tela inteira ---------- */}
      <section className="relative isolate flex min-h-svh flex-col overflow-hidden pt-[calc(var(--nav-h)+40px)] pb-6 lg:pt-[calc(var(--nav-h)+56px)] lg:pb-10">
        <img
          className="hero-photo absolute inset-0 -z-20 h-full w-full object-cover object-[70%_center]"
          src={publicUrl('/img/photo-f193940391.jpg')}
          srcSet={publicSrcSet('/img/photo-f193940391-960.jpg 960w, /img/photo-f193940391-1280.jpg 1280w, /img/photo-f193940391.jpg 1920w')}
          sizes="100vw"
          width={1920}
          height={1208}
          alt=""
          fetchPriority="high"
          decoding="async"
        />
        <div
          className="absolute inset-0 -z-10"
          style={{
            background:
              'linear-gradient(90deg, rgb(5 5 5 / 0.94) 0%, rgb(5 5 5 / 0.82) 38%, rgb(5 5 5 / 0.35) 72%, rgb(5 5 5 / 0.25) 100%), linear-gradient(180deg, rgb(5 5 5 / 0.55) 0%, transparent 30%, transparent 62%, rgb(5 5 5 / 0.96) 100%)',
          }}
        />
        {/* Diagonais douradas finas nos cantos, como nas artes do grupo */}
        <svg className="pointer-events-none absolute top-[var(--nav-h)] right-0 -z-10 hidden h-48 w-48 md:block" viewBox="0 0 192 192" aria-hidden="true">
          <path d="M40 0 192 152M96 0l96 96" stroke="#e1bc6d" strokeOpacity="0.45" strokeWidth="1" />
        </svg>
        <svg className="pointer-events-none absolute bottom-0 left-0 -z-10 hidden h-40 w-40 md:block" viewBox="0 0 160 160" aria-hidden="true">
          <path d="M0 40 120 160M0 96l64 64" stroke="#e1bc6d" strokeOpacity="0.35" strokeWidth="1" />
        </svg>

        <div className="wrap flex flex-1 flex-col">
          <div data-enter className="max-w-[680px]">
            <p className="flex items-center gap-3 text-[14px] text-ivory/80">
              <span className="relative flex size-2">
                <span className="status-ping absolute inset-0 rounded-full bg-opportunity" />
                <span className="relative size-2 rounded-full bg-opportunity" />
              </span>
              <span className="tnum">{stats ? updatedLabel(stats.lastUpdateAt, now) : 'Carregando…'}</span>
            </p>
            <h1 className="mt-5 text-[clamp(36px,5.2vw,66px)] leading-[1.06] font-medium tracking-[-0.02em]">
              Imóveis em leilão no Paraná, <span className="text-gold-gradient">numa busca só</span>
            </h1>
            <p className="mt-6 max-w-[580px] text-[17px] leading-relaxed text-ivory/85 lg:text-[18px]">
              Todo dia o Apex Leilões lê a lista da Caixa e os sites dos leiloeiros do PR, mostra o preço da praça
              vigente e leva você direto à página do lote.
            </p>
          </div>

          <div data-enter className="mt-10 max-w-[980px]">
            <HeroSearch cities={cities} />
          </div>

          <dl className="mt-auto grid grid-cols-3 gap-4 border-t border-white/10 pt-6 sm:max-w-[720px]">
            <div>
              <dt className="text-[13px] text-warm-gray">Imóveis abertos</dt>
              <dd className="tnum mt-1 font-display text-[clamp(22px,2.4vw,30px)] font-medium text-apex-white">{stats ? stats.activeLots : '—'}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-warm-gray">Cidades do PR</dt>
              <dd className="tnum mt-1 font-display text-[clamp(22px,2.4vw,30px)] font-medium text-apex-white">{stats ? stats.cities.length : '—'}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-warm-gray">Fontes lidas por dia</dt>
              <dd className="tnum mt-1 font-display text-[clamp(22px,2.4vw,30px)] font-medium text-apex-white">{stats ? stats.activeSources : '—'}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* ---------- Praças da semana ---------- */}
      <Screen id="semana">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="label-caps text-gold">Próximos 7 dias</p>
            <h2 className="mt-3 text-[clamp(28px,3.4vw,44px)] leading-tight font-medium tracking-[-0.015em]">
              Praças desta semana. <span className="text-warm-gray">Preço já na praça vigente.</span>
            </h2>
          </div>
          <Link to="/busca?praca=7&ordem=praca-asc" className="link-draw inline-flex shrink-0 items-center gap-2 text-[15px] font-medium text-gold">
            {week ? `Ver as ${week.total} praças da semana` : 'Ver as praças da semana'}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        {weekError ? (
          <LoadError className="mt-12" message={weekError.message} onRetry={reloadWeek} />
        ) : !week ? (
          <LotGridSkeleton count={3} className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3" />
        ) : week.items.length === 0 ? (
          <p className="mt-12 rounded-md border border-dashed border-line px-6 py-10 text-[15px] text-warm-gray">
            Nenhuma praça nos próximos 7 dias. Veja todos os imóveis abertos na busca.
          </p>
        ) : (
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {week.items.map((v) => (
              <LotCard key={v.lot.id} view={v} now={now} />
            ))}
          </div>
        )}
      </Screen>

      {/* ---------- Como funciona ---------- */}
      <Screen id="como-funciona" className="bg-graphite">
        <h2 className="text-[clamp(28px,3.4vw,44px)] leading-tight font-medium tracking-[-0.015em]">
          Da lista do banco ao lote certo.{' '}
          <span className="text-warm-gray md:block">O lance continua no site do leiloeiro.</span>
        </h2>

        <div className="mt-14 grid items-center gap-4 lg:grid-cols-[1fr_96px_1.15fr_96px_1fr] lg:gap-0">
          <ul className="space-y-3" aria-label="Fontes lidas">
            {sources.map((s) => (
              <li key={s.id} className="flex items-center justify-between rounded-md border border-line bg-apex-black px-5 py-4">
                <span className="font-medium text-apex-white">{s.name}</span>
                <span className="text-[13px] text-warm-gray">{s.frequencyPerDay}x por dia</span>
              </li>
            ))}
          </ul>

          <svg className="hidden h-[200px] w-full lg:block" viewBox="0 0 96 200" preserveAspectRatio="none" aria-hidden="true">
            {[30, 100, 170].map((y) => (
              <g key={y}>
                <path d={`M0 ${y} C 48 ${y}, 48 100, 96 100`} fill="none" stroke="#4a443b" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
                <path className="pulse-line" d={`M0 ${y} C 48 ${y}, 48 100, 96 100`} fill="none" stroke="#e1bc6d" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              </g>
            ))}
          </svg>
          <div className="mx-auto h-8 w-px bg-line lg:hidden" aria-hidden="true" />

          <div className="rounded-md border border-gold-deep/60 bg-apex-black p-7 shadow-[0_0_0_6px_rgb(225_188_109/0.04)]">
            <p className="label-caps text-gold">Apex Leilões</p>
            <ul className="mt-5 space-y-3 text-[15px] text-ivory">
              <li className="flex gap-3"><span className="tnum text-gold-deep">01</span>Lê as listagens e guarda só o que mudou</li>
              <li className="flex gap-3"><span className="tnum text-gold-deep">02</span>Padroniza tipo, área, cidade e praça</li>
              <li className="flex gap-3"><span className="tnum text-gold-deep">03</span>Calcula preço vigente e desconto</li>
            </ul>
          </div>

          <svg className="hidden h-[200px] w-full lg:block" viewBox="0 0 96 200" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 100 H96" stroke="#4a443b" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
            <path className="pulse-line" d="M0 100 H96" stroke="#e1bc6d" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="mx-auto h-8 w-px bg-line lg:hidden" aria-hidden="true" />

          <div className="rounded-md border border-line bg-apex-black p-6">
            <p className="font-medium text-apex-white">Site do leiloeiro</p>
            <p className="mt-2 text-[15px] text-warm-gray">Lance, edital e cadastro. A ferramenta só leva você até lá.</p>
          </div>
        </div>

        <div className="mt-14 grid gap-8 border-t border-line pt-10 md:grid-cols-3">
          <div>
            <h3 className="font-sans text-[17px] font-medium">Uma regra de preço para todos</h3>
            <p className="mt-2 text-[15px] text-warm-gray">
              Na 2ª praça vale o mínimo da 2ª praça. Um imóvel com 40% de desconto aparece com 40%.
            </p>
          </div>
          <div>
            <h3 className="font-sans text-[17px] font-medium">Riscos marcados no card</h3>
            <p className="mt-2 text-[15px] text-warm-gray">
              Ocupado, parte ideal e direitos do executado viram etiquetas antes de você abrir o edital.
            </p>
          </div>
          <div>
            <h3 className="font-sans text-[17px] font-medium">Lote encerrado sai da busca</h3>
            <p className="mt-2 text-[15px] text-warm-gray">
              Vendido ou suspenso some na coleta seguinte. Removido da fonte, em até 48 horas.
            </p>
          </div>
        </div>
      </Screen>

      {/* ---------- Por cidade ---------- */}
      <Screen id="cidades">
        <h2 className="text-[clamp(28px,3.4vw,44px)] leading-tight font-medium tracking-[-0.015em]">
          Imóveis por cidade do Paraná
        </h2>
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(stats?.cities ?? []).map((c) => (
            <li key={c.city}>
              <Link
                to={`/busca?cidade=${encodeURIComponent(c.city)}`}
                className="card-lift group flex items-center justify-between gap-4 rounded-md border border-line bg-graphite px-6 py-5"
              >
                <span>
                  <span className="block font-display text-[19px] font-medium text-apex-white">{c.city}</span>
                  <span className="tnum mt-1 block text-[14px] text-warm-gray">a partir de {formatBRL(c.minPrice)}</span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="tnum font-display text-[24px] font-medium text-gold">{c.count}</span>
                  <ArrowRight size={18} className="text-warm-gray transition-transform duration-200 group-hover:translate-x-1 group-hover:text-gold" aria-hidden="true" />
                  <span className="sr-only">{c.count === 1 ? 'imóvel' : 'imóveis'}</span>
                </span>
              </Link>
            </li>
          ))}
          {stats && stats.cities.length % 3 !== 0 && (
            <li className={stats.cities.length % 3 === 1 ? 'lg:col-span-2' : ''}>
              <Link
                to="/busca"
                className="card-lift group flex h-full items-center justify-between gap-4 rounded-md border border-gold-deep/50 bg-apex-black px-6 py-5"
              >
                <span>
                  <span className="block font-display text-[19px] font-medium text-gold">Todo o Paraná</span>
                  <span className="mt-1 block text-[14px] text-warm-gray">Todas as cidades, do menor preço ao maior</span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="tnum font-display text-[24px] font-medium text-gold">{stats.activeLots}</span>
                  <ArrowRight size={18} className="text-gold transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                  <span className="sr-only">imóveis</span>
                </span>
              </Link>
            </li>
          )}
        </ul>
        <div className="mt-10 flex flex-wrap items-center gap-2">
          <span className="mr-2 text-[14px] text-warm-gray">Por tipo:</span>
          {PROPERTY_TYPES.map((t) => (
            <Link key={t} to={`/busca?tipo=${t}`} className="chip">
              {propertyTypeLabel[t]}
            </Link>
          ))}
        </div>
      </Screen>

      {/* ---------- Fechamento ---------- */}
      <section className="border-t border-line py-24 lg:py-32">
        <div className="wrap flex flex-col items-start gap-8 md:flex-row md:items-end md:justify-between">
          <h2 className="max-w-2xl text-[clamp(30px,4vw,52px)] leading-[1.08] font-medium tracking-[-0.02em]">
            Veja o imóvel antes da praça, <span className="text-gold-gradient">não depois</span>
          </h2>
          <Link to="/busca" className="btn btn-primary btn-lg">
            <Search size={18} aria-hidden="true" />
            Buscar imóveis
          </Link>
        </div>
      </section>
    </>
  )
}
