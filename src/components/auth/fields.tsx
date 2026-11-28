import { useState, type ComponentProps, type ReactNode } from 'react'
import { CircleAlert, Eye, EyeOff, type LucideIcon } from 'lucide-react'

interface TextFieldProps extends Omit<ComponentProps<'input'>, 'id'> {
  id: string
  label: string
  error?: string | null
  hint?: ReactNode
  icon?: LucideIcon
  /** Conteúdo à direita do rótulo, como o link "Esqueci minha senha". */
  labelAside?: ReactNode
  /** Botão dentro do campo, à direita. */
  trailing?: ReactNode
}

/** Campo com rótulo visível, ícone opcional e erro anunciado ao leitor de tela. */
export function TextField({
  id,
  label,
  error,
  hint,
  icon: Icon,
  labelAside,
  trailing,
  className = '',
  'aria-describedby': extraDescribedBy,
  ...input
}: TextFieldProps) {
  const hintId = hint ? `${id}-dica` : undefined
  const errorId = error ? `${id}-erro` : undefined
  const describedBy = [errorId, hintId, extraDescribedBy].filter(Boolean).join(' ') || undefined

  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[14px] font-medium text-ivory">
          {label}
        </label>
        {labelAside}
      </div>
      <div className="relative mt-2">
        {Icon && (
          <Icon
            size={18}
            strokeWidth={1.6}
            className={`pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 ${error ? 'text-alert' : 'text-warm-gray'}`}
            aria-hidden="true"
          />
        )}
        <input
          id={id}
          className={`input ${Icon ? 'has-icon' : ''} ${trailing ? 'has-trailing' : ''}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...input}
        />
        {trailing && <div className="absolute inset-y-0 right-1 flex items-center">{trailing}</div>}
      </div>
      {error && (
        <p id={errorId} className="mt-2 flex items-start gap-1.5 text-[13px] text-alert">
          <CircleAlert size={15} className="mt-[3px] shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
      {hint && (
        <div id={hintId} className="mt-2 text-[13px] text-warm-gray">
          {hint}
        </div>
      )}
    </div>
  )
}

type PasswordFieldProps = Omit<TextFieldProps, 'type' | 'trailing'>

/** Campo de senha com botão para mostrar ou ocultar o que foi digitado. */
export function PasswordField(props: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)
  return (
    <TextField
      {...props}
      type={visible ? 'text' : 'password'}
      autoCapitalize="off"
      autoCorrect="off"
      spellCheck={false}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="grid size-11 place-items-center rounded-md text-warm-gray transition-colors hover:text-gold"
          aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
          aria-pressed={visible}
          aria-controls={props.id}
        >
          {visible ? <EyeOff size={19} strokeWidth={1.6} aria-hidden="true" /> : <Eye size={19} strokeWidth={1.6} aria-hidden="true" />}
        </button>
      }
    />
  )
}

interface CheckboxProps extends Omit<ComponentProps<'input'>, 'id' | 'type'> {
  id: string
  children: ReactNode
  error?: string | null
}

export function Checkbox({ id, children, error, ...input }: CheckboxProps) {
  const errorId = error ? `${id}-erro` : undefined
  return (
    <div>
      <div className="flex items-start gap-3">
        <input
          id={id}
          type="checkbox"
          className="check mt-0.5"
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
          {...input}
        />
        <label htmlFor={id} className="cursor-pointer text-[14px] leading-relaxed text-ivory/85">
          {children}
        </label>
      </div>
      {error && (
        <p id={errorId} className="mt-2 ml-8 flex items-start gap-1.5 text-[13px] text-alert">
          <CircleAlert size={15} className="mt-[3px] shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  )
}
