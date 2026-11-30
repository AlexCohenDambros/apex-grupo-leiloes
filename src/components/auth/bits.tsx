import type { ReactNode } from 'react'
import { Check, CircleAlert, Info } from 'lucide-react'
import { useAuth } from '@/auth/context'

/** Aviso no topo do formulário. Erros usam role="alert" para serem lidos na hora. */
export function FormAlert({ tone, children }: { tone: 'error' | 'info'; children: ReactNode }) {
  const isError = tone === 'error'
  const Icon = isError ? CircleAlert : Info
  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-md border px-4 py-3 text-[14px] ${
        isError ? 'border-alert/50 bg-alert/10 text-ivory' : 'border-gold-deep/50 bg-gold/[0.06] text-ivory/90'
      }`}
    >
      <Icon size={18} className={`mt-0.5 shrink-0 ${isError ? 'text-alert' : 'text-gold'}`} aria-hidden="true" />
      <div>{children}</div>
    </div>
  )
}

export function SubmitButton({ loading, loadingLabel, children }: { loading: boolean; loadingLabel: string; children: ReactNode }) {
  return (
    <button type="submit" className="btn btn-primary btn-lg w-full" disabled={loading} aria-busy={loading}>
      {loading ? (
        <>
          <span className="spinner" aria-hidden="true" />
          {loadingLabel}
        </>
      ) : (
        children
      )}
    </button>
  )
}

/** Etapas do cadastro: 1 dados da conta, 2 código de acesso. */
export function SignupSteps({ current }: { current: 1 | 2 }) {
  const steps = ['Dados da conta', 'Código de acesso']
  return (
    <ol className="flex items-center gap-3" aria-label="Etapas do cadastro">
      {steps.map((label, i) => {
        const n = i + 1
        const done = n < current
        const active = n === current
        return (
          <li key={label} className="flex flex-1 items-center gap-3" aria-current={active ? 'step' : undefined}>
            <span
              className={`grid size-7 shrink-0 place-items-center rounded-full border text-[13px] font-semibold ${
                done
                  ? 'border-gold bg-gold text-apex-black'
                  : active
                    ? 'border-gold text-gold'
                    : 'border-line text-warm-gray'
              }`}
            >
              {done ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : n}
            </span>
            <span className={`text-[13px] font-medium ${active || done ? 'text-ivory' : 'text-warm-gray'}`}>
              {label}
              {done && <span className="sr-only"> (concluída)</span>}
            </span>
            {n < steps.length && <span className="h-px flex-1 bg-line" aria-hidden="true" />}
          </li>
        )
      })}
    </ol>
  )
}

export function AuthHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div>
      <h1 className="text-[clamp(28px,3vw,34px)] leading-tight font-semibold tracking-[-0.015em]">{title}</h1>
      {children && <p className="mt-3 text-[15px] leading-relaxed text-warm-gray">{children}</p>}
    </div>
  )
}

/** Nota do protótipo nas telas de conta: deixa claro que nada é validado de verdade. */
export function PrototypeNote({ children }: { children: ReactNode }) {
  const { mode } = useAuth()
  if (mode !== 'mock') return null
  return (
    <p className="mt-8 rounded-md border border-dashed border-line px-4 py-3 text-[13px] text-warm-gray">
      <span className="font-medium text-ivory/80">Protótipo:</span> {children}
    </p>
  )
}
