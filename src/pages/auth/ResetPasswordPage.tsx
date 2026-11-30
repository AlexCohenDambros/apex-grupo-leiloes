import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Check, Lock, TriangleAlert } from 'lucide-react'
import { AuthError } from '@/auth/types'
import { useAuth } from '@/auth/context'
import { PasswordField } from '@/components/auth/fields'
import { PasswordStrengthMeter } from '@/components/auth/PasswordStrengthMeter'
import { AuthHeading, FormAlert, PrototypeNote, SubmitButton } from '@/components/auth/bits'
import { PASSWORD_MAX, validateNewPassword, validatePasswordConfirmation } from '@/lib/validation'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

/**
 * Tela aberta pelo link do e-mail de recuperação. Com Supabase, o link traz um token
 * de uso único e a troca é feita com supabase.auth.updateUser({ password }).
 */
export default function ResetPasswordPage() {
  useDocumentTitle('Criar nova senha')
  const { status, mode, resetPassword } = useAuth()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [touched, setTouched] = useState({ password: false, confirm: false })
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const errors = {
    password: validateNewPassword(password),
    confirm: validatePasswordConfirmation(password, confirm),
  }
  const show = (k: keyof typeof errors) => (touched[k] || submitted ? errors[k] : null)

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
      await resetPassword(password)
      setDone(true)
    } catch (err) {
      setFormError(err instanceof AuthError ? err.message : 'Não foi possível salvar a senha agora. Tente de novo em instantes.')
    } finally {
      setLoading(false)
    }
  }

  if (status === 'loading') return <div className="skeleton h-[420px]" aria-busy="true" aria-label="Carregando" />

  // Com Supabase, o link do e-mail cria uma sessão temporária. Sem ela, o link expirou ou já foi usado.
  if (mode === 'supabase' && status === 'guest' && !done) {
    return (
      <div>
        <span className="grid size-14 place-items-center rounded-full border border-amber/60 bg-amber/10 text-amber">
          <TriangleAlert size={26} strokeWidth={1.6} aria-hidden="true" />
        </span>
        <div className="mt-6">
          <AuthHeading title="Link expirado">
            Este link de nova senha expirou ou já foi usado. Peça outro: ele chega em alguns minutos.
          </AuthHeading>
        </div>
        <Link to="/recuperar-senha" className="btn btn-primary btn-lg mt-8 w-full">
          Pedir novo link
        </Link>
      </div>
    )
  }

  if (done) {
    return (
      <div role="status">
        <span className="grid size-14 place-items-center rounded-full border border-gold bg-gold/10 text-gold">
          <Check size={26} strokeWidth={2.2} aria-hidden="true" />
        </span>
        <div className="mt-6">
          <AuthHeading title="Senha alterada">Use a nova senha da próxima vez que entrar.</AuthHeading>
        </div>
        <Link to={status === 'active' ? '/' : '/entrar'} className="btn btn-primary btn-lg mt-8 w-full">
          {status === 'active' ? 'Voltar para a plataforma' : 'Entrar com a nova senha'}
        </Link>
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

      <PrototypeNote>esta tela abre pelo link do e-mail. Aqui, qualquer senha forte é aceita.</PrototypeNote>
    </div>
  )
}
