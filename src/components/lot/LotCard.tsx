import { Link } from 'react-router'
import { ArrowUpRight, CalendarDays, Lock } from 'lucide-react'
import type { LotView } from '@/data/repository'
import { formatBRL, formatDateShort, formatTime, modalityLabel, summaryLine } from '@/lib/format'
import { countdownLabel } from '@/lib/countdown'
import { LotVisual } from './LotVisual'
import { LotTags } from './LotTags'
import { priceBasisLabel } from './priceLabel'
import { ModalityTag } from '@/components/ui/Tag'

interface Props {
  view: LotView
  now: Date
  headingLevel?: 'h2' | 'h3'
  /** Visitante sem conta: o card leva ao login e o botão do leiloeiro vira "Entrar para ver". */
  locked?: boolean
}

/**
 * Card do imóvel (seção Interface do plano). O card inteiro leva ao resumo;
 * o botão "Ver no leiloeiro" fica acima do link do card e abre a rota /ir em nova aba.
 */
export function LotCard({ view, now, headingLevel = 'h3', locked = false }: Props) {
  const { lot, source, price, discount, nextRoundAt } = view
  const Heading = headingLevel
  const countdown = nextRoundAt ? countdownLabel(nextRoundAt, now) : null
  const highDiscount = discount !== null && discount >= 0.3
  const lotHref = `/imovel/${lot.id}`
  const loginHref = `/entrar?redirect=${encodeURIComponent(lotHref)}`

  return (
    <article className="card-lift group relative flex flex-col overflow-hidden rounded-md border border-line bg-graphite">
      <div className="relative aspect-[16/10]">
        <LotVisual seed={lot.id} type={lot.type} rural={lot.type === 'area-rural'} className="absolute inset-0" />
        <div className="absolute left-4 top-4">
          <ModalityTag>{modalityLabel[lot.modality]}</ModalityTag>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-[13px] text-warm-gray">
          {summaryLine({
            type: lot.type,
            areaM2: lot.privateAreaM2 ?? lot.totalAreaM2,
            bedrooms: lot.bedrooms,
            parkingSpots: lot.parkingSpots,
          })}
        </p>
        <Heading className="mt-1.5 font-sans text-[17px] leading-snug font-medium text-apex-white">
          <Link to={locked ? loginHref : lotHref} className="after:absolute after:inset-0 after:content-['']">
            {lot.district}, {lot.city}
          </Link>
        </Heading>

        <div className="mt-4 flex items-baseline gap-3">
          <p className="tnum font-display text-[26px] leading-none font-semibold text-gold">
            {formatBRL(price.value)}
          </p>
          <span className="text-[13px] font-medium text-ivory/80">{priceBasisLabel(price)}</span>
        </div>
        <p className="tnum mt-2 text-[14px] text-warm-gray">
          Avaliação {formatBRL(lot.appraisalValue)}
          {discount !== null && discount > 0 && (
            <span className={highDiscount ? 'font-medium text-opportunity' : 'text-ivory/80'}>
              {' · '}
              {Math.round(discount * 100)}% abaixo
            </span>
          )}
        </p>

        {nextRoundAt && (
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-ivory/85">
            <CalendarDays size={15} strokeWidth={1.5} className="text-warm-gray" aria-hidden="true" />
            <span className="tnum">
              Praça em {formatDateShort(nextRoundAt.toISOString())} às {formatTime(nextRoundAt.toISOString())}
            </span>
            {countdown && <span className="tnum font-medium text-amber">· {countdown}</span>}
          </p>
        )}

        <div className="mt-4">
          <LotTags lot={lot} max={3} />
        </div>

        <div className="mt-auto pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <span className="truncate text-[13px] text-warm-gray">{source.name}</span>
            {locked ? (
              <Link
                to={loginHref}
                className="btn btn-secondary btn-sm relative z-10"
                aria-label={`Entrar para ver o edital e o leiloeiro: ${lot.district}, ${lot.city}`}
              >
                <Lock size={14} aria-hidden="true" />
                Entrar para ver
              </Link>
            ) : (
              <a
                href={`/ir/${lot.id}`}
                target="_blank"
                rel="noopener"
                className="btn btn-secondary btn-sm relative z-10"
                aria-label={`Ver no leiloeiro: ${lot.district}, ${lot.city} (abre em nova aba)`}
              >
                Ver no leiloeiro
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}
