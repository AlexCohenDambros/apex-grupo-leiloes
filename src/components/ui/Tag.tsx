import type { ReactNode } from 'react'

type Tone = 'neutral' | 'gold' | 'opportunity' | 'alert' | 'amber'

const tones: Record<Tone, string> = {
  neutral: 'border-line bg-graphite text-ivory',
  gold: 'border-gold-deep/60 bg-apex-black/70 text-gold',
  opportunity: 'border-opportunity/40 bg-opportunity/10 text-opportunity',
  alert: 'border-alert/40 bg-alert/10 text-alert',
  amber: 'border-amber/40 bg-amber/10 text-amber',
}

export function Tag({ tone = 'neutral', children, title }: { tone?: Tone; children: ReactNode; title?: string }) {
  return (
    <span
      title={title}
      className={`inline-flex min-h-7 items-center gap-1.5 rounded-full border px-2.5 text-[13px] leading-none font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  )
}

/** Etiqueta de modalidade em caixa alta, sobre a imagem do card. */
export function ModalityTag({ children }: { children: ReactNode }) {
  return (
    <span className="label-caps inline-flex min-h-7 items-center rounded-full border border-gold-deep/50 bg-apex-black/80 px-3 text-[11px] text-gold backdrop-blur-sm">
      {children}
    </span>
  )
}
