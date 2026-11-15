import type { LotRound } from '@/data/types'
import { formatBRL, formatDateTime } from '@/lib/format'

interface Props {
  rounds: LotRound[]
  active: LotRound | null
  now: Date
}

/** Praças do leilão: a vigente em dourado, as passadas apagadas. */
export function RoundsTimeline({ rounds, active, now }: Props) {
  const sorted = [...rounds].sort((a, b) => a.number - b.number)
  return (
    <ol className="relative space-y-5 border-l border-line pl-6">
      {sorted.map((r) => {
        const isActive = active?.number === r.number
        const isPast = !isActive && new Date(r.startsAt) < now
        return (
          <li key={r.number} className="relative">
            <span
              className={`absolute top-1.5 -left-[29px] size-[9px] rounded-full border ${
                isActive ? 'border-gold bg-gold shadow-[0_0_0_4px_rgb(225_188_109/0.18)]' : 'border-line bg-graphite'
              }`}
              aria-hidden="true"
            />
            <div className="flex items-baseline justify-between gap-4">
              <p className={`text-[14px] font-medium ${isActive ? 'text-gold' : isPast ? 'text-warm-gray line-through' : 'text-ivory'}`}>
                {r.number}ª praça
                {isActive && <span className="sr-only"> (vigente)</span>}
                {isPast && <span className="sr-only"> (encerrada)</span>}
              </p>
              <p className={`tnum text-[15px] font-semibold ${isActive ? 'text-apex-white' : 'text-warm-gray'}`}>
                {formatBRL(r.minimumValue)}
              </p>
            </div>
            <p className="tnum mt-0.5 text-[13px] text-warm-gray">{formatDateTime(r.startsAt)}</p>
          </li>
        )
      })}
    </ol>
  )
}
