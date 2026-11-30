import { useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { ArrowRight, Check, KeyRound } from 'lucide-react'
import { useAuth } from '@/auth/context'
import { AuthError, PLAN_LABEL, type SessionUser } from '@/auth/types'
import { TextField } from '@/components/auth/fields'
import { AuthHeading, FormAlert, PrototypeNote, SignupSteps, SubmitButton } from '@/components/auth/bits'
import { SignOutDialog } from '@/components/auth/SignOutDialog'
import { formatAccessCode, safeRedirect, validateAccessCode } from '@/lib/validation'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

export default function ActivatePage() {
  useDocumentTitle('Ativar conta')
  const { user, status, activate } = useAuth()
  const [params] = useSearchParams()
  const redirect = safeRedirect(params.get('redirect'))

  const [code, setCode] = useState('')
  const [touched, setTouched] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [activated, setActivated] = useState<SessionUser | null>(null)
  const [confirmSignOut, setConfirmSignOut] = useState(false)

  // Vindo do link de confirmação do e-mail, a sessão leva um instante para ser lida.
  if (status === 'loading') return <div className="skeleton h-[420px]" aria-busy="true" aria-label="Carregando" />
  if (status === 'guest') return <Navigate to="/entrar" replace />
  if (status === 'active' && !activated) return <Navigate to={redirect} replace />

  if (activated) {
    return (
      <div className="text-center" data-enter>
        <span className="mx-auto grid size-16 place-items-center rounded-full border border-gold bg-gold/10 text-gold">
          <Check size={30} strokeWidth={2.2} aria-hidden="true" />
        </span>
        <h1 className="mt-6 text-[clamp(28px,3vw,34px)] font-semibold tracking-[-0.015em]">Conta ativada</h1>
        <p className="mx-auto mt-3 max-w-sm text-[15px] text-warm-gray">
          {activated.firstName}, seu acesso ao Apex Leilões está liberado. Busca, editais e o link para o leiloeiro já estão
          disponíveis.
        </p>
        <div className="mx-auto mt-8 max-w-sm rounded-md border border-gold-deep/50 bg-graphite px-5 py-4 text-left">
          <p className="label-caps text-[11px] text-warm-gray">Plano liberado</p>
          <p className="mt-1 font-display text-[18px] font-medium text-gold">
            {activated.plan ? PLAN_LABEL[activated.plan] : 'Apex Leilões'}
          </p>
        </div>
        <Link to={redirect} className="btn btn-primary btn-lg mt-8 w-full max-w-sm" autoFocus>
          {redirect === '/' ? 'Começar a buscar imóveis' : 'Continuar de onde parei'}
          <ArrowRight size={18} className="arrow" aria-hidden="true" />
        </Link>
      </div>
    )
  }

  const error = validateAccessCode(code)
  const shownError = touched || submitted ? error : null

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitted(true)
    setFormError(null)
    if (error) {
      document.getElementById('ativar-codigo')?.focus()
      return
    }
    setLoading(true)
    try {
      setActivated(await activate(code))
    } catch (err) {
      setFormError(err instanceof AuthError ? err.message : 'Não foi possível validar o código agora. Tente de novo em instantes.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <SignupSteps current={2} />

      <div className="mt-8">
        <AuthHeading title="Ative sua conta">
          {user?.firstName ? `${user.firstName}, falta` : 'Falta'} só o código único que você recebeu ao comprar o Leilões
          Professional ou o Leilões Mastermind.
        </AuthHeading>
      </div>

      <form noValidate onSubmit={onSubmit} className="mt-8 space-y-5">
        {formError ? (
          <FormAlert tone="error">{formError}</FormAlert>
        ) : (
          user?.status === 'suspended' && (
            <FormAlert tone="error">
              Seu acesso está suspenso por reembolso ou estorno da compra. Fale com o suporte da Apex Academy.
            </FormAlert>
          )
        )}

        <TextField
          id="ativar-codigo"
          label="Código de acesso"
          icon={KeyRound}
          placeholder="XXXX-XXXX-XXXX"
          autoComplete="one-time-code"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          value={code}
          onChange={(e) => setCode(formatAccessCode(e.target.value))}
          onBlur={() => setTouched(true)}
          error={shownError}
          maxLength={29}
          className="[&_input]:font-mono [&_input]:text-[18px] [&_input]:tracking-[0.18em] [&_input]:uppercase"
          required
        />

        <details className="group rounded-md border border-line bg-graphite px-4 py-3 text-[14px]">
          <summary className="cursor-pointer list-none font-medium text-ivory marker:hidden">
            <span className="flex items-center justify-between gap-3">
              Onde encontro meu código?
              <span className="text-gold transition-transform group-open:rotate-45" aria-hidden="true">+</span>
            </span>
          </summary>
          <p className="mt-3 text-warm-gray">
            Ele chega por e-mail logo depois que a compra é aprovada e também fica na área de membros do curso. Cada código
            vale para uma conta e só pode ser usado uma vez.
          </p>
        </details>

        <div className="pt-2">
          <SubmitButton loading={loading} loadingLabel="Validando código…">
            Ativar conta
            <ArrowRight size={18} className="arrow" aria-hidden="true" />
          </SubmitButton>
        </div>
      </form>

      <div className="mt-8 space-y-3 text-center text-[14px] text-warm-gray">
        <p>
          Ainda não tem o código?{' '}
          <Link to="/#planos" className="link-draw font-medium text-gold">
            Conheça os planos
          </Link>
        </p>
        <p>
          Não é {user?.email}?{' '}
          <button type="button" onClick={() => setConfirmSignOut(true)} className="link-draw font-medium text-ivory">
            Sair e usar outra conta
          </button>
        </p>
      </div>

      <PrototypeNote>
        qualquer código com 8 letras e números ou mais ativa a conta. Códigos que começam com MM liberam o Mastermind; os
        demais, o Professional.
      </PrototypeNote>

      <SignOutDialog open={confirmSignOut} onClose={() => setConfirmSignOut(false)} />
    </div>
  )
}
