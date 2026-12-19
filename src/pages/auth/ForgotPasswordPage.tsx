import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, Mail, MailCheck } from 'lucide-react'
import { useAuth } from '@/auth/context'
import { TextField } from '@/components/auth/fields'
import { AuthHeading, FormAlert, PrototypeNote, SubmitButton } from '@/components/auth/bits'
import { useBotShield } from '@/components/auth/useBotShield'
import { AuthError } from '@/auth/types'
import { normalizeEmail, validateEmail } from '@/lib/validation'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

const RESEND_SECONDS = 60

export default function ForgotPasswordPage() {
  useDocumentTitle('Recuperar senha')
  const { requestPasswordReset, demoRecoveryLink } = useAuth()
  const [email, setEmail] = useState('')
  const [touched, setTouched] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)
  const [sendError, setSendError] = useState<string | null>(null)
  const shield = useBotShield('recovery')

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  const error = validateEmail(email)

  async function send(target: string) {
    setSendError(null)
    const guard = shield.check()
    if (!guard.ok) {
      if (guard.reason === 'honeypot') {
        // Robô: mostra a mesma confirmação de sempre, sem pedir nada ao servidor.
        setSentTo(target)
        setCooldown(RESEND_SECONDS)
      } else {
        setSendError(guard.message)
      }
      return
    }
    setLoading(true)
    try {
      await requestPasswordReset(target, guard.captchaToken)
      setSentTo(target)
      setCooldown(RESEND_SECONDS)
    } catch (err) {
      setSendError(err instanceof AuthError ? err.message : 'Não foi possível enviar agora. Tente de novo em instantes.')
    } finally {
      setLoading(false)
      shield.reset()
    }
  }

  const demoLink = sentTo ? demoRecoveryLink() : null

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitted(true)
    if (error) {
      document.getElementById('recuperar-email')?.focus()
      return
    }
    await send(normalizeEmail(email))
  }

  if (sentTo) {
    return (
      <div>
        <span className="grid size-14 place-items-center rounded-full border border-gold-deep/60 bg-gold/10 text-gold">
          <MailCheck size={26} strokeWidth={1.6} aria-hidden="true" />
        </span>
        <div className="mt-6" role="status">
          <AuthHeading title="Confira seu e-mail">
            Se existir uma conta com <span className="text-ivory">{sentTo}</span>, você vai receber em alguns minutos um link
            para criar uma nova senha. Olhe também a caixa de spam.
          </AuthHeading>
        </div>

        {sendError && (
          <div className="mt-6">
            <FormAlert tone="error">{sendError}</FormAlert>
          </div>
        )}

        <div className="mt-8 space-y-3">
          {shield.fields}
          <Link to="/entrar" className="btn btn-primary btn-lg w-full">
            Voltar para o login
          </Link>
          <button
            type="button"
            className="btn btn-secondary w-full"
            disabled={cooldown > 0 || loading}
            onClick={() => void send(sentTo)}
          >
            {loading ? 'Reenviando…' : cooldown > 0 ? `Reenviar e-mail em ${cooldown}s` : 'Reenviar e-mail'}
          </button>
          <button type="button" className="link-draw mx-auto block text-[14px] font-medium text-warm-gray hover:text-ivory" onClick={() => setSentTo(null)}>
            Usar outro e-mail
          </button>
        </div>

        <PrototypeNote>
          nenhum e-mail é enviado.{' '}
          {demoLink && (
            <Link to={demoLink} className="font-medium text-gold underline-offset-4 hover:underline">
              Abrir o link que o e-mail teria
            </Link>
          )}
        </PrototypeNote>
      </div>
    )
  }

  return (
    <div>
      <Link to="/entrar" className="link-draw inline-flex items-center gap-2 text-[14px] font-medium text-warm-gray hover:text-ivory">
        <ArrowLeft size={16} aria-hidden="true" />
        Voltar para o login
      </Link>
      <div className="mt-6">
        <AuthHeading title="Recuperar senha">
          Informe o e-mail da sua conta. Enviamos um link para você criar uma nova senha.
        </AuthHeading>
      </div>

      <form noValidate onSubmit={onSubmit} className="mt-8 space-y-6">
        {sendError && <FormAlert tone="error">{sendError}</FormAlert>}
        <TextField
          id="recuperar-email"
          label="E-mail"
          type="email"
          icon={Mail}
          autoComplete="email"
          inputMode="email"
          placeholder="nome@exemplo.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => setTouched(true)}
          error={touched || submitted ? error : null}
          maxLength={254}
          required
        />
        {shield.fields}
        <SubmitButton loading={loading} loadingLabel="Enviando…">
          Enviar link de recuperação
        </SubmitButton>
      </form>
    </div>
  )
}
