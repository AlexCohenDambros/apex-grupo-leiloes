import { Lock } from 'lucide-react'
import type { RoundState } from '@/lib/pricing'

/**
 * Selo da situação da praça sobre a imagem do card e na página do imóvel.
 * Praça marcada não ganha selo (a data já aparece no card).
 */
export function RoundStateBadge({ state, className = '' }: { state: RoundState | null; className?: string }) {
  if (state === 'em-andamento') {
    return (
      <span
        className={`inline-flex min-h-7 items-center gap-2 rounded-full border border-amber/70 bg-apex-black/85 px-3 text-[12px] font-semibold text-amber backdrop-blur-sm ${className}`}
      >
        <span className="relative flex size-2" aria-hidden="true">
          <span className="live-ping absolute inset-0 rounded-full bg-amber" />
          <span className="relative size-2 rounded-full bg-amber" />
        </span>
        Praça em andamento
      </span>
    )
  }
  if (state === 'encerrada') {
    return (
      <span
        className={`inline-flex min-h-7 items-center gap-1.5 rounded-full border border-white/20 bg-apex-black/85 px-3 text-[12px] font-semibold text-ivory/85 backdrop-blur-sm ${className}`}
      >
        <Lock size={12} aria-hidden="true" />
        Praça encerrada
      </span>
    )
  }
  return null
}
