import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Check, Lock, TriangleAlert } from 'lucide-react'
import { AuthError } from '@/auth/types'
import { useAuth } from '@/auth/context'
import { PasswordField } from '@/components/auth/fields'
import { PasswordStrengthMeter } from '@/components/auth/PasswordStrengthMeter'
import { AuthHeading, FormAlert, PrototypeNote, SubmitButton } from '@/components/auth/bits'
import {
  hasAuthLinkParams,
  isRecoveryTokenLink,
  parseAuthLink,
  recoveryProblemOf,
  stripAuthLinkParams,
  type AuthLinkParams,
  type RecoveryProblem,
} from '@/lib/authLink'
import { PASSWORD_MAX, validateNewPassword, validatePasswordConfirmation } from '@/lib/validation'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

/** Sem sessão e sem token: o link expirou, já foi usado ou foi aberto em outro navegador (fluxo PKCE). */
type Problem = RecoveryProblem | 'no-session'

const PROBLEM_TEXT: Record<Problem, string> = {
  expired: 'Este link de nova senha expirou ou já foi usado. Cada link vale uma vez e por tempo limitado. Peça outro: ele chega em alguns minutos.',
  invalid: 'Este link de nova senha não é válido. Peça um novo e use o link do e-mail mais recente.',
  'no-session':
    'Não conseguimos abrir este link. Ele pode ter expirado, já ter sido usado ou ter sido aberto em outro navegador ou aparelho. Peça um novo link e abra o e-mail neste navegador.',
}

/**
 * Tela aberta pelo link do e-mail de nova senha (/redefinir-senha). Aceita os três formatos do link
 * (src/lib/authLink.ts):
 *  - ?token_hash=…&type=recovery: o token só é trocado pela sessão quando o aluno salva a nova senha;
 *  - ?code=… (PKCE): o supabase-js já abriu a sessão de recuperação antes desta tela;
 *  - ?error=… ou #error=…: link expirado ou recusado.
 * Os parâmetros saem da URL logo depois de lidos. Depois de salvar, só leva a caminhos fixos do site.
 */
export default function ResetPasswordPage() {
  useDocumentTitle('Criar nova senha')
  const { status, mode, passwordRecovery, acknowledgePasswordRecovery, verifyRecoveryToken, resetPassword, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  // O link é lido uma vez, na abertura da tela, antes de sair da URL.
  const [link] = useState<AuthLinkParams>(() => parseAuthLink(location.search, location.hash))
  const tokenUsed = useRef(false)

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [touched, setTouched] = useState({ password: false, confirm: false })
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [failure, setFailure] = useState<Problem | null>(null)

  // Esta é a tela de destino do evento PASSWORD_RECOVERY: o site para de redirecionar para cá.
  useEffect(() => {
    if (passwordRecovery) acknowledgePasswordRecovery()
  }, [passwordRecovery, acknowledgePasswordRecovery])

  // Tira o token da URL (histórico e Referer) assim que a sessão terminou de carregar.
  // Antes disso o supabase-js ainda pode estar lendo o ?code=… do fluxo PKCE.
  useEffect(() => {
    if (status === 'loading' || !hasAuthLinkParams(location.search, location.hash)) return
    const clean = stripAuthLinkParams(location.search, location.hash)
    navigate({ pathname: location.pathname, search: clean.search, hash: clean.hash }, { replace: true })
  }, [status, location.pathname, location.search, location.hash, navigate])

  const errors = {
    password: validateNewPassword(password),
    confirm: validatePasswordConfirmation(password, confirm),
  }
  const show = (k: keyof typeof errors) => (touched[k] || submitted ? errors[k] : null)

  const hasToken = isRecoveryTokenLink(link)
  const problem: Problem | null =
    failure ?? (link.errorCode ? recoveryProblemOf(link.errorCode) : !hasToken && status === 'guest' ? 'no-session' : null)

  // "Recuperar senha" é só para quem não está logado: com uma sessão aberta, sai dela antes.
  async function requestNewLink() {
    if (status !== 'guest') await signOut().catch(() => undefined)
    navigate('/recuperar-senha')
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitted(true)
    if (errors.password || errors.confirm) {
      document.getElementById(errors.password ? 'nova-senha' : 'nova-senha-confirmar')?.focus()
      return
    }
    setLoading(true)
    setFormError(null)
    try {
      // O token do link só é gasto aqui, quando a pessoa salva: um robô que "abriu" o e-mail antes não o invalida.
      if (hasToken && link.tokenHash && !tokenUsed.current) {
        await verifyRecoveryToken(link.tokenHash)
        tokenUsed.current = true
      }
      await resetPassword(password)
      setDone(true)
    } catch (err) {
      if (err instanceof AuthError && (err.code === 'recovery_link_invalid' || (err.code === 'session_expired' && !tokenUsed.current))) {
        setFailure(err.code === 'recovery_link_invalid' ? 'expired' : 'no-session')
      } else {
        setFormError(err instanceof AuthError ? err.message : 'Não foi possível salvar a senha agora. Tente de novo em instantes.')
      }
    } finally {
      setLoading(false)
    }
  }

  if (status === 'loading') return <div className="skeleton h-[420px]" aria-busy="true" aria-label="Carregando" />

  if (done) {
    // Destinos fixos do próprio site (sem redirecionamento vindo da URL).
    const next =
      status === 'active'
        ? { to: '/', label: 'Ir para a busca de imóveis' }
        : status === 'pending'
          ? { to: '/ativar', label: 'Continuar para a ativação' }
          : { to: '/entrar', label: 'Entrar com a nova senha' }
    return (
      <div role="status">
        <span className="grid size-14 place-items-center rounded-full border border-gold bg-gold/10 text-gold">
          <Check size={26} strokeWidth={2.2} aria-hidden="true" />
        </span>
        <div className="mt-6">
          <AuthHeading title="Senha alterada">
            Sua nova senha já vale. Por segurança, encerramos as sessões abertas em outros aparelhos.
          </AuthHeading>
        </div>
        <Link to={next.to} className="btn btn-primary btn-lg mt-8 w-full">
          {next.label}
        </Link>
      </div>
    )
  }

  if (problem) {
    return (
      <div>
        <span className="grid size-14 place-items-center rounded-full border border-amber/60 bg-amber/10 text-amber">
          <TriangleAlert size={26} strokeWidth={1.6} aria-hidden="true" />
        </span>
        <div className="mt-6" role="alert">
          <AuthHeading title={problem === 'invalid' ? 'Link inválido' : 'Link expirado'}>{PROBLEM_TEXT[problem]}</AuthHeading>
        </div>
        <div className="mt-8 space-y-3">
          <button type="button" className="btn btn-primary btn-lg w-full" onClick={() => void requestNewLink()}>
            Pedir novo link
          </button>
          <Link to="/entrar" className="btn btn-secondary w-full">
            Voltar para o login
          </Link>
        </div>
        {mode === 'mock' && (
          <PrototypeNote>o link vale uma vez e por 1 hora. Peça outro em "Esqueci minha senha" e use o link que aparece lá.</PrototypeNote>
        )}
      </div>
    )
  }

  return (
    <div>
      <AuthHeading title="Criar nova senha">Escolha uma senha forte, diferente das que você usa em outros sites.</AuthHeading>

      <form noValidate onSubmit={onSubmit} className="mt-8 space-y-5">
        {formError && <FormAlert tone="error">{formError}</FormAlert>}
        <div>
          <PasswordField
            id="nova-senha"
            label="Nova senha"
            icon={Lock}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, password: true }))}
            error={show('password')}
            maxLength={PASSWORD_MAX}
            aria-describedby="nova-senha-forca"
            required
          />
          <PasswordStrengthMeter id="nova-senha-forca" password={password} />
        </div>
        <PasswordField
          id="nova-senha-confirmar"
          label="Confirmar nova senha"
          icon={Lock}
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, confirm: true }))}
          error={show('confirm')}
          maxLength={PASSWORD_MAX}
          required
        />
        <div className="pt-2">
          <SubmitButton loading={loading} loadingLabel="Salvando…">
            Salvar nova senha
          </SubmitButton>
        </div>
      </form>

      <PrototypeNote>esta tela abre pelo link do e-mail. Aqui, qualquer senha forte é aceita e nada sai deste navegador.</PrototypeNote>
    </div>
  )
}
