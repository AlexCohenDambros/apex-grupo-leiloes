import { Check } from 'lucide-react'
import { PASSWORD_RULES, passwordStrength, type StrengthLevel } from '@/lib/validation'

const LEVEL: Record<StrengthLevel, { label: string; color: string }> = {
  empty: { label: 'Digite uma senha', color: 'var(--color-line)' },
  weak: { label: 'Fraca', color: 'var(--color-alert)' },
  medium: { label: 'Média', color: 'var(--color-caution)' },
  strong: { label: 'Forte', color: 'var(--color-opportunity)' },
}

/**
 * Barra que cresce a cada regra cumprida: vermelha (fraca), amarela (média) e verde
 * quando todas as regras são atendidas. A lista mostra o que falta.
 */
export function PasswordStrengthMeter({ id, password }: { id: string; password: string }) {
  const { ratio, level, passed } = passwordStrength(password)
  const { label, color } = LEVEL[level]

  return (
    <div id={id} className="mt-3">
      <div className="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <div
          className="h-full rounded-full transition-[width,background-color] duration-300 ease-out"
          style={{ width: `${ratio * 100}%`, backgroundColor: color }}
        />
      </div>
      <p className="mt-2 text-[13px] text-warm-gray" aria-live="polite">
        Força da senha:{' '}
        <span className="font-semibold" style={{ color: level === 'empty' ? undefined : color }}>
          {label}
        </span>
      </p>
      <ul className="mt-3 grid gap-x-4 gap-y-1.5 sm:grid-cols-2" aria-label="Regras da senha">
        {PASSWORD_RULES.map((rule) => {
          const ok = passed[rule.id]
          return (
            <li key={rule.id} className={`flex items-center gap-2 text-[13px] transition-colors ${ok ? 'text-ivory' : 'text-warm-gray'}`}>
              <span
                className={`grid size-4 shrink-0 place-items-center rounded-full border transition-colors ${
                  ok ? 'border-opportunity bg-opportunity text-apex-black' : 'border-[#5a544b]'
                }`}
                aria-hidden="true"
              >
                {ok && <Check size={11} strokeWidth={3} />}
              </span>
              {rule.label}
              <span className="sr-only">{ok ? '(cumprida)' : '(pendente)'}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
