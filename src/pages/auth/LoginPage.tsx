import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowRight, Lock, Mail } from 'lucide-react'
import { useAuth } from '@/auth/context'
import { AuthError } from '@/auth/types'
import { TextField, PasswordField } from '@/components/auth/fields'
import { AuthHeading, FormAlert, PrototypeNote, SubmitButton } from '@/components/auth/bits'
import { useBotShield } from '@/components/auth/useBotShield'
import { validateEmail } from '@/lib/validation'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

function redirectNotice(redirect: string | null): string | null {
  if (!redirect) return null
  if (redirect.startsWith('/imovel/')) return 'Entre na sua conta para ver o resumo e o edital deste imóvel.'
  if (redirect.startsWith('/ir/')) return 'Entre na sua conta para seguir até a página do lote no leiloeiro.'
  if (redirect.startsWith('/busca')) return 'Entre na sua conta para usar a busca de imóveis.'
  return 'Entre na sua conta para continuar.'
}

export default function LoginPage() {
  useDocumentTitle('Entrar')
  const { signIn, resendConfirmation } = useAuth()
  const [params] = useSearchParams()
  const redirect = params.get('redirect')
  const notice = redirectNotice(redirect)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [touched, setTouched] = useState({ email: false, password: false })
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [unconfirmed, setUnconfirmed] = useState(false)
  const [resent, setResent] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const shield = useBotShield('login')

  const errors = {
    email: validateEmail(email),
    password: password ? null : 'Digite sua senha.',
  }
  const show = (k: keyof typeof errors) => (touched[k] || submitted ? errors[k] : null)

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitted(true)
    setFormError(null)
    setUnconfirmed(false)
    setResent('idle')
    if (errors.email || errors.password) {
      document.getElementById(errors.email ? 'login-email' : 'login-senha')?.focus()
      return
    }
    const guard = shield.check()
    if (!guard.ok) {
      // Robô que preencheu o campo isca: a mesma resposta de uma senha errada, sem chamar o servidor.
      setFormError(guard.reason === 'honeypot' ? 'E-mail ou senha incorretos.' : guard.message)
      return
    }
    setLoading(true)
    try {
      await signIn(email, password, guard.captchaToken)
      // O guard de rota leva ao destino (ou à ativação, se a conta ainda não tem código).
    } catch (err) {
      setFormError(err instanceof AuthError ? err.message : 'Não foi possível entrar agora. Tente de novo em instantes.')
      setUnconfirmed(err instanceof AuthError && err.code === 'email_not_confirmed')
      setLoading(false)
    } finally {
      // O token do CAPTCHA vale uma vez: pede outro para a próxima tentativa (ou o reenvio).
      shield.reset()
    }
  }

  async function resend() {
    const guard = shield.check()
    if (!guard.ok) {
      setResent('error')
      return
    }
    setResent('sending')
    try {
      await resendConfirmation(email, guard.captchaToken)
      setResent('sent')
    } catch {
      setResent('error')
    } finally {
      shield.reset()
    }
  }

  const signupHref = redirect ? `/cadastro?redirect=${encodeURIComponent(redirect)}` : '/cadastro'

  return (
    <div>
      <AuthHeading title="Entrar">Acesse a busca de imóveis com o e-mail e a senha da sua conta.</AuthHeading>

      <form noValidate onSubmit={onSubmit} className="mt-8 space-y-5">
        {formError ? (
          <FormAlert tone="error">
            {formError}
            {unconfirmed && (
              <span className="mt-2 block">
                {resent === 'sent' ? (
                  <span className="text-opportunity">Enviamos um novo link de confirmação.</span>
                ) : (
                  <button
                    type="button"
                    disabled={resent === 'sending'}
                    onClick={() => void resend()}
                    className="font-semibold text-gold underline-offset-4 hover:underline"
                  >
                    {resent === 'sending' ? 'Enviando…' : resent === 'error' ? 'Não deu certo. Tentar reenviar de novo' : 'Reenviar e-mail de confirmação'}
                  </button>
                )}
              </span>
            )}
          </FormAlert>
        ) : (
          notice && <FormAlert tone="info">{notice}</FormAlert>
        )}

        <TextField
          id="login-email"
          label="E-mail"
          type="email"
          icon={Mail}
          autoComplete="email"
          inputMode="email"
          placeholder="nome@exemplo.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, email: true }))}
          error={show('email')}
          maxLength={254}
          required
        />

        <PasswordField
          id="login-senha"
          label="Senha"
          icon={Lock}
          autoComplete="current-password"
          placeholder="Sua senha"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, password: true }))}
          error={show('password')}
          maxLength={72}
          required
          labelAside={
            <Link to="/recuperar-senha" className="link-draw text-[13px] font-medium text-gold">
              Esqueci minha senha
            </Link>
          }
        />

        {shield.fields}

        <div className="pt-2">
          <SubmitButton loading={loading} loadingLabel="Entrando…">
            Entrar
            <ArrowRight size={18} className="arrow" aria-hidden="true" />
          </SubmitButton>
        </div>
        <p className="text-center text-[13px] text-warm-gray">Você continua conectado neste navegador até sair da conta.</p>
      </form>

      <div className="mt-8 flex items-center gap-4" aria-hidden="true">
        <span className="h-px flex-1 bg-line" />
        <span className="text-[12px] text-warm-gray">ou</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <div className="mt-8 rounded-md border border-line bg-graphite p-5">
        <p className="text-[15px] font-medium text-apex-white">Primeiro acesso?</p>
        <p className="mt-1 text-[14px] text-warm-gray">
          Crie sua conta com o código que você recebeu ao comprar o Leilões Professional ou o Leilões Mastermind.
        </p>
        <Link to={signupHref} className="btn btn-secondary mt-4 w-full">
          Criar conta com meu código
        </Link>
      </div>

      <PrototypeNote>qualquer e-mail válido e qualquer senha entram. Nada sai deste navegador.</PrototypeNote>
    </div>
  )
}
