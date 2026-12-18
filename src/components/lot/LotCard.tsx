import { Link } from 'react-router'
import { ArrowUpRight, CalendarDays, Gavel, Lock } from 'lucide-react'
import type { LotView } from '@/data/repository'
import { formatBRL, formatDateShort, formatTime, modalityLabel, summaryLine } from '@/lib/format'
import { countdownLabel } from '@/lib/countdown'
import { LotVisual } from './LotVisual'
import { LotTags } from './LotTags'
import { RoundStateBadge } from './RoundStateBadge'
import { AuctioneerExitLink } from './AuctioneerExit'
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
 * o botão "Ver no leiloeiro" fica acima do link do card e abre o popup de saída para o leiloeiro.
 * Com a praça em andamento ou encerrada, o card avisa, mas os dois cliques continuam iguais.
 */
export function LotCard({ view, now, headingLevel = 'h3', locked = false }: Props) {
  const { lot, source, price, discount, nextRoundAt, roundState } = view
  const Heading = headingLevel
  const closed = roundState === 'encerrada'
  const live = roundState === 'em-andamento'
  const countdown = roundState === 'agendada' && nextRoundAt ? countdownLabel(nextRoundAt, now) : null
  const highDiscount = discount !== null && discount >= 0.3
  const lotHref = `/imovel/${lot.id}`
  const loginHref = `/entrar?redirect=${encodeURIComponent(lotHref)}`
  const lastRoundAt = closed ? price.round?.startsAt : undefined

  return (
    <article
      data-round-state={roundState ?? 'venda-direta'}
      className={`card-lift group relative flex flex-col overflow-hidden rounded-md border bg-graphite ${
        live ? 'border-amber/40' : 'border-line'
      }`}
    >
      <div className="relative aspect-[16/10]">
        <LotVisual
          seed={lot.id}
          type={lot.type}
          rural={lot.type === 'area-rural'}
          className={`absolute inset-0 transition-[filter,opacity] duration-300 ${closed ? 'opacity-60 grayscale' : ''}`}
        />
        <div className="absolute top-4 left-4">
          <ModalityTag>{modalityLabel[lot.modality]}</ModalityTag>
        </div>
        <RoundStateBadge state={roundState} className="absolute top-4 right-4" />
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

        <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className={`tnum font-display text-[26px] leading-none font-semibold ${closed ? 'text-ivory/60' : 'text-gold'}`}>
            {formatBRL(price.value)}
          </p>
          <span className="text-[13px] font-medium text-ivory/80">{priceBasisLabel(price)}</span>
        </div>
        <p className="tnum mt-2 text-[14px] text-warm-gray">
          Avaliação {formatBRL(lot.appraisalValue)}
          {discount !== null && discount > 0 && (
            <span className={highDiscount && !closed ? 'font-medium text-opportunity' : 'text-ivory/80'}>
              {' · '}
              {Math.round(discount * 100)}% abaixo
            </span>
          )}
        </p>

        {live && nextRoundAt && (
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] font-medium text-amber">
            <Gavel size={15} strokeWidth={1.75} aria-hidden="true" />
            <span className="tnum">Começou hoje às {formatTime(nextRoundAt.toISOString())}</span>
            <span className="hidden font-normal text-ivory/80 sm:inline">· lances no site do leiloeiro</span>
          </p>
        )}
        {roundState === 'agendada' && nextRoundAt && (
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-ivory/85">
            <CalendarDays size={15} strokeWidth={1.5} className="text-warm-gray" aria-hidden="true" />
            <span className="tnum">
              Praça em {formatDateShort(nextRoundAt.toISOString())} às {formatTime(nextRoundAt.toISOString())}
            </span>
            {countdown && (
              <span className="tnum font-medium text-amber">
                <span className="hidden sm:inline">· </span>
                {countdown}
              </span>
            )}
          </p>
        )}
        {closed && (
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-warm-gray">
            <Lock size={14} aria-hidden="true" />
            <span className="tnum">
              {lastRoundAt ? `Aconteceu em ${formatDateShort(lastRoundAt)}` : 'Praças encerradas'} · aguardando resultado
            </span>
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
              <AuctioneerExitLink
                lotId={lot.id}
                backLabel="Voltar"
                className="btn btn-secondary btn-sm relative z-10"
                aria-label={`Ver no leiloeiro: ${lot.district}, ${lot.city}`}
              >
                Ver no leiloeiro
                <ArrowUpRight size={15} aria-hidden="true" />
              </AuctioneerExitLink>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}
