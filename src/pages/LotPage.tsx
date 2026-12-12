import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, ArrowUpRight, CircleAlert, FileText, Gavel, Info, Lock, TriangleAlert } from 'lucide-react'
import { repository } from '@/data/repository'
import { useQuery } from '@/lib/useQuery'
import { PageSkeleton } from '@/components/ui/PageSkeleton'
import { LoadError } from '@/components/ui/LoadError'
import { RoundStateBadge } from '@/components/lot/RoundStateBadge'
import { LotVisual } from '@/components/lot/LotVisual'
import { LotTags } from '@/components/lot/LotTags'
import { RoundsTimeline } from '@/components/lot/RoundsTimeline'
import { priceBasisLabel } from '@/components/lot/priceLabel'
import { ModalityTag } from '@/components/ui/Tag'
import {
  formatArea,
  formatBRL,
  formatDateTime,
  formatPercent,
  formatTime,
  modalityLabel,
  propertyTypeLabel,
  riskExplanation,
  riskLabel,
} from '@/lib/format'
import { countdownLabel } from '@/lib/countdown'
import { useNow } from '@/lib/useNow'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import NotFoundPage from './NotFoundPage'

const occupancyLabel = { ocupado: 'Ocupado', desocupado: 'Desocupado', 'nao-informado': 'Não informado' } as const
const docLabel = { edital: 'Edital do leilão', matricula: 'Matrícula do imóvel', laudo: 'Laudo de avaliação' } as const
const statusLabel = { aberto: 'aberto', suspenso: 'suspenso', vendido: 'vendido', encerrado: 'encerrado', removido: 'removido da fonte' } as const

export default function LotPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const now = useNow()
  const { data: view, loading, error, reload } = useQuery(`lot:${id}`, (signal) => repository.getLot(id, signal))
  useDocumentTitle(view ? `${view.lot.title}, ${view.lot.city}` : loading ? 'Carregando imóvel' : 'Imóvel não encontrado')

  if (loading && !view) return <PageSkeleton />
  if (error) {
    return (
      <div className="wrap pt-[calc(var(--nav-h)+48px)] pb-24">
        <LoadError message={error.message} onRetry={reload} />
      </div>
    )
  }
  if (!view) return <NotFoundPage />

  const { lot, source, price, discount, pricePerM2, nextRoundAt, roundState } = view
  const isOpen = lot.status === 'aberto'
  const countdown = isOpen && roundState === 'agendada' && nextRoundAt ? countdownLabel(nextRoundAt, now) : null
  const goBack = () => (window.history.length > 1 ? navigate(-1) : navigate('/busca'))

  const facts: [string, string][] = [
    ['Tipo', propertyTypeLabel[lot.type]],
    ['Área privativa', formatArea(lot.privateAreaM2) || '—'],
    ['Área total', formatArea(lot.totalAreaM2) || '—'],
    ['Quartos', lot.bedrooms ? String(lot.bedrooms) : '—'],
    ['Vagas', lot.parkingSpots ? String(lot.parkingSpots) : '—'],
    ['Ocupação', occupancyLabel[lot.occupancy]],
    ['Modalidade', modalityLabel[lot.modality]],
    ['Comitente', lot.consignor],
    ['Preço por m²', pricePerM2 ? formatBRL(Math.round(pricePerM2)) : '—'],
  ]

  return (
    <div className="wrap pt-[calc(var(--nav-h)+32px)] pb-24">
      <button type="button" onClick={goBack} className="link-draw inline-flex items-center gap-2 text-[14px] text-warm-gray hover:text-ivory">
        <ArrowLeft size={16} aria-hidden="true" />
        Voltar para a busca
      </button>

      {!isOpen && (
        <div role="alert" className="mt-6 flex gap-3 rounded-md border border-amber/40 bg-amber/10 p-4 text-[15px]">
          <TriangleAlert size={20} className="mt-0.5 shrink-0 text-amber" aria-hidden="true" />
          <p>
            Este lote está <strong className="font-semibold">{statusLabel[lot.status]}</strong> desde a última coleta e já saiu da
            busca. Os dados abaixo ficam como histórico, e o link para o site do leiloeiro continua disponível.
          </p>
        </div>
      )}

      {isOpen && roundState === 'em-andamento' && nextRoundAt && (
        <div role="status" className="mt-6 flex gap-3 rounded-md border border-amber/50 bg-amber/10 p-4 text-[15px]">
          <Gavel size={20} className="mt-0.5 shrink-0 text-amber" aria-hidden="true" />
          <p>
            A <strong className="font-semibold">{price.round?.number ?? ''}ª praça está acontecendo agora</strong> (começou às{' '}
            {formatTime(nextRoundAt.toISOString())}). Os lances são feitos no site de {source.name}.
          </p>
        </div>
      )}
      {isOpen && roundState === 'encerrada' && (
        <div role="status" className="mt-6 flex gap-3 rounded-md border border-line bg-graphite p-4 text-[15px]">
          <Lock size={20} className="mt-0.5 shrink-0 text-warm-gray" aria-hidden="true" />
          <p>
            As praças deste imóvel <strong className="font-semibold">já aconteceram</strong> e o resultado ainda não chegou na coleta.
            Confira a situação no site de {source.name}.
          </p>
        </div>
      )}

      <header className="mt-6">
        <div className="flex flex-wrap items-center gap-2">
          <ModalityTag>{modalityLabel[lot.modality]}</ModalityTag>
          {isOpen && <RoundStateBadge state={roundState} />}
        </div>
        <h1 className="mt-4 text-[clamp(28px,3.4vw,44px)] leading-tight font-medium tracking-[-0.015em]">{lot.title}</h1>
        <p className="mt-2 text-[16px] text-warm-gray">
          {lot.street} · {lot.district}, {lot.city}/{lot.uf}
        </p>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7 xl:col-span-8">
          <LotVisual seed={lot.id} type={lot.type} rural={lot.type === 'area-rural'} className="relative aspect-[16/9] rounded-md border border-line" />

          <section className="mt-12" aria-labelledby="dados">
            <h2 id="dados" className="text-[22px] font-medium">Dados do imóvel</h2>
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
              {facts.map(([k, v]) => (
                <div key={k} className="border-b border-line pb-4">
                  <dt className="text-[13px] text-warm-gray">{k}</dt>
                  <dd className="tnum mt-1 text-[16px] font-medium text-ivory">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6">
              <LotTags lot={lot} />
            </div>
          </section>

          <section className="mt-12" aria-labelledby="atencao">
            <h2 id="atencao" className="text-[22px] font-medium">Pontos de atenção</h2>
            {lot.riskFlags.length > 0 ? (
              <ul className="mt-5 space-y-3">
                {lot.riskFlags.map((r) => (
                  <li key={r} className="flex gap-3 rounded-md border border-alert/30 bg-alert/5 p-4">
                    <CircleAlert size={20} className="mt-0.5 shrink-0 text-alert" aria-hidden="true" />
                    <p className="text-[15px]">
                      <strong className="font-semibold text-apex-white">{riskLabel[r]}.</strong> {riskExplanation[r]}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-[15px] text-warm-gray">
                O anúncio não traz sinais de risco conhecidos. Isso não substitui a leitura do edital e da matrícula.
              </p>
            )}
          </section>

          <section className="mt-12" aria-labelledby="documentos">
            <h2 id="documentos" className="text-[22px] font-medium">Documentos oficiais</h2>
            <p className="mt-2 text-[15px] text-warm-gray">
              Ficam no site de {source.name}. A ferramenta só aponta para eles e nunca copia o conteúdo.
            </p>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {lot.documents.map((d) => (
                <li key={d.kind}>
                  <a
                    href={`/ir/${lot.id}`}
                    target="_blank"
                    rel="noopener"
                    className="card-lift flex items-center justify-between gap-4 rounded-md border border-line bg-graphite p-4"
                  >
                    <span className="flex items-center gap-3">
                      <FileText size={20} strokeWidth={1.5} className="text-gold" aria-hidden="true" />
                      <span className="font-medium">{docLabel[d.kind]}</span>
                    </span>
                    <ArrowUpRight size={16} className="text-warm-gray" aria-hidden="true" />
                    <span className="sr-only">(abre em nova aba)</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-12" aria-labelledby="fontes">
            <h2 id="fontes" className="text-[22px] font-medium">Onde este imóvel aparece</h2>
            <ul className="mt-5 divide-y divide-line border-y border-line">
              <li className="flex items-center justify-between gap-4 py-4">
                <span>
                  <span className="font-medium">{source.name}</span>
                  <span className="ml-2 text-[13px] text-gold">recebe o lance</span>
                </span>
                <span className="tnum text-[13px] text-warm-gray">lote {lot.externalId}</span>
              </li>
              {lot.alsoListedOn.map((a) => (
                <li key={a.sourceId} className="flex items-center justify-between gap-4 py-4">
                  <span className="font-medium">{a.sourceName ?? a.sourceId}</span>
                  <span className="text-[13px] text-warm-gray">mesmo imóvel, link secundário</span>
                </li>
              ))}
            </ul>
          </section>

          {lot.history.length > 0 && (
            <section className="mt-12" aria-labelledby="historico">
              <h2 id="historico" className="text-[22px] font-medium">Histórico</h2>
              <ul className="mt-5 space-y-3">
                {lot.history.map((h, i) => (
                  <li key={i} className="tnum flex flex-wrap gap-x-3 text-[15px]">
                    <span className="text-warm-gray">{formatDateTime(h.at)}</span>
                    <span>
                      {h.field === 'preco' ? 'Preço' : 'Status'}: {h.previous} → <span className="text-apex-white">{h.next}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Coluna fixa com preço, praças e CTA */}
        <aside className="lg:col-span-5 xl:col-span-4" aria-label="Preço e praças">
          <div className="sticky top-[calc(var(--nav-h)+24px)] rounded-md border border-line bg-graphite p-6">
            <p className="text-[14px] font-medium text-ivory/80">{priceBasisLabel(price)}</p>
            <p className="tnum mt-1 font-display text-[clamp(30px,3vw,38px)] leading-tight font-semibold text-gold">
              {formatBRL(price.value)}
            </p>
            <p className="tnum mt-2 text-[15px] text-warm-gray">
              Avaliação {formatBRL(lot.appraisalValue)}
              {discount !== null && discount > 0 && (
                <span className={discount >= 0.3 ? 'font-medium text-opportunity' : 'text-ivory/80'}>
                  {' · '}
                  {formatPercent(discount)} abaixo
                </span>
              )}
            </p>

            {lot.rounds.length > 0 && (
              <div className="mt-6 border-t border-line pt-6">
                <RoundsTimeline rounds={lot.rounds} active={isOpen && roundState !== 'encerrada' ? price.round : null} now={now} />
              </div>
            )}

            {countdown && (
              <p className="tnum mt-6 rounded-md border border-amber/30 bg-amber/10 px-4 py-3 text-[15px] font-medium text-amber">
                {countdown} para a praça
              </p>
            )}

            <a
              href={`/ir/${lot.id}`}
              target="_blank"
              rel="noopener"
              className={`btn btn-lg mt-6 w-full ${isOpen && roundState !== 'encerrada' ? 'btn-primary' : 'btn-secondary'}`}
            >
              Ver no leiloeiro
              <ArrowUpRight size={18} aria-hidden="true" />
              <span className="sr-only">(abre em nova aba)</span>
            </a>
            {!isOpen && (
              <Link to="/busca" className="link-draw mt-4 block text-center text-[14px] font-medium text-gold">
                Ver imóveis abertos
              </Link>
            )}
            <p className="mt-3 text-center text-[13px] text-warm-gray">
              Lance, edital e cadastro ficam no site de {source.name}.
            </p>
          </div>

          <div className="mt-4 flex gap-3 rounded-md border border-line p-4 text-[13px] leading-relaxed text-warm-gray">
            <Info size={18} className="mt-0.5 shrink-0 text-gold" aria-hidden="true" />
            <p>
              Informações reproduzidas do site do leiloeiro em <span className="tnum text-ivory">{formatDateTime(lot.lastSeenAt)}</span>.
              Confira sempre o edital e a matrícula antes de dar lance. Neste protótipo, o imóvel é fictício.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
