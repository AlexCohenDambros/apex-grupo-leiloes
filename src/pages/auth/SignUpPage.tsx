import { useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowRight, CalendarDays, CircleCheck, CircleX, Lock, Mail } from 'lucide-react'
import { useAuth } from '@/auth/context'
import { AuthError } from '@/auth/types'
import { Checkbox, PasswordField, TextField } from '@/components/auth/fields'
import { PasswordStrengthMeter } from '@/components/auth/PasswordStrengthMeter'
import { ConfirmEmailNotice } from '@/components/auth/ConfirmEmailNotice'
import { AuthHeading, FormAlert, PrototypeNote, SignupSteps, SubmitButton } from '@/components/auth/bits'
import { useBotShield } from '@/components/auth/useBotShield'
import {
  PASSWORD_MAX,
  birthInputToIso,
  formatBirthDateInput,
  validateBirthDateInput,
  validateEmail,
  validateName,
  validateNewPassword,
  validatePasswordConfirmation,
} from '@/lib/validation'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

type Field = 'firstName' | 'lastName' | 'email' | 'birthDate' | 'password' | 'confirm' | 'terms'

/** Ordem dos campos na tela: o primeiro com erro recebe o foco ao enviar. */
const FIELD_IDS: Record<Field, string> = {
  firstName: 'cadastro-nome',
  lastName: 'cadastro-sobrenome',
  email: 'cadastro-email',
  birthDate: 'cadastro-nascimento',
  password: 'cadastro-senha',
  confirm: 'cadastro-confirmar',
  terms: 'cadastro-termos',
}

export default function SignUpPage() {
  useDocumentTitle('Criar conta')
  const { signUp } = useAuth()
  const [params] = useSearchParams()
  const redirect = params.get('redirect')
  const now = useMemo(() => new Date(), [])

  const [values, setValues] = useState({
    firstName: '',
    lastName: '',
    email: '',
    birthDate: '',
    password: '',
    confirm: '',
    terms: false,
    marketing: false,
  })
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [awaitingConfirmation, setAwaitingConfirmation] = useState<string | null>(null)
  const shield = useBotShield('signup')

  const errors: Record<Field, string | null> = {
    firstName: validateName(values.firstName, 'nome'),
    lastName: validateName(values.lastName, 'sobrenome'),
    email: validateEmail(values.email),
    birthDate: validateBirthDateInput(values.birthDate, now),
    password: validateNewPassword(values.password),
    confirm: validatePasswordConfirmation(values.password, values.confirm),
    terms: values.terms ? null : 'Para criar a conta, aceite os Termos de Uso e a Política de Privacidade.',
  }
  const show = (k: Field) => (touched[k] || submitted ? errors[k] : null)
  const set = <K extends keyof typeof values>(k: K, v: (typeof values)[K]) => setValues((s) => ({ ...s, [k]: v }))
  const blur = (k: Field) => () => setTouched((t) => ({ ...t, [k]: true }))

  const confirmMatches = values.confirm.length > 0 && values.confirm === values.password

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitted(true)
    setFormError(null)
    const firstInvalid = (Object.keys(FIELD_IDS) as Field[]).find((k) => errors[k])
    if (firstInvalid) {
      document.getElementById(FIELD_IDS[firstInvalid])?.focus()
      return
    }
    const guard = shield.check()
    if (!guard.ok) {
      setFormError(guard.reason === 'honeypot' ? 'Não foi possível criar a conta agora. Tente de novo em instantes.' : guard.message)
      return
    }
    setLoading(true)
    try {
      const result = await signUp({
        email: values.email,
        password: values.password,
        firstName: values.firstName,
        lastName: values.lastName,
        birthDate: birthInputToIso(values.birthDate) ?? '',
        acceptedTerms: values.terms,
        marketingOptIn: values.marketing,
      }, guard.captchaToken)
      if (result.needsEmailConfirmation) {
        setAwaitingConfirmation(values.email.trim().toLowerCase())
        setLoading(false)
      }
      // Sem confirmação de e-mail, a sessão já existe e o guard de rota leva à etapa 2 (código).
    } catch (err) {
      setFormError(err instanceof AuthError ? err.message : 'Não foi possível criar a conta agora. Tente de novo em instantes.')
      setLoading(false)
    } finally {
      shield.reset()
    }
  }

  const loginHref = redirect ? `/entrar?redirect=${encodeURIComponent(redirect)}` : '/entrar'

  if (awaitingConfirmation) return <ConfirmEmailNotice email={awaitingConfirmation} />

  return (
    <div>
      <SignupSteps current={1} />

      <div className="mt-8">
        <AuthHeading title="Criar sua conta">
          Na próxima etapa, você informa o código que recebeu ao comprar o Leilões Professional ou o Leilões Mastermind.
        </AuthHeading>
      </div>

      <form noValidate onSubmit={onSubmit} className="mt-8 space-y-5">
        {formError && <FormAlert tone="error">{formError}</FormAlert>}

        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            id={FIELD_IDS.firstName}
            label="Nome"
            autoComplete="given-name"
            value={values.firstName}
            onChange={(e) => set('firstName', e.target.value)}
            onBlur={blur('firstName')}
            error={show('firstName')}
            maxLength={60}
            required
          />
          <TextField
            id={FIELD_IDS.lastName}
            label="Sobrenome"
            autoComplete="family-name"
            value={values.lastName}
            onChange={(e) => set('lastName', e.target.value)}
            onBlur={blur('lastName')}
            error={show('lastName')}
            maxLength={60}
            required
          />
        </div>

        <TextField
          id={FIELD_IDS.email}
          label="E-mail"
          type="email"
          icon={Mail}
          autoComplete="email"
          inputMode="email"
          placeholder="nome@exemplo.com"
          value={values.email}
          onChange={(e) => set('email', e.target.value)}
          onBlur={blur('email')}
          error={show('email')}
          maxLength={254}
          hint="Use o mesmo e-mail da compra do curso. Enviamos um link de confirmação para ele."
          required
        />

        <TextField
          id={FIELD_IDS.birthDate}
          label="Data de nascimento"
          icon={CalendarDays}
          autoComplete="bday"
          inputMode="numeric"
          placeholder="DD/MM/AAAA"
          maxLength={10}
          value={values.birthDate}
          onChange={(e) => set('birthDate', formatBirthDateInput(e.target.value))}
          onBlur={blur('birthDate')}
          error={show('birthDate')}
          hint="A conta é para maiores de 18 anos."
          required
        />

        <div>
          <PasswordField
            id={FIELD_IDS.password}
            label="Senha"
            icon={Lock}
            autoComplete="new-password"
            placeholder="Crie uma senha forte"
            value={values.password}
            onChange={(e) => set('password', e.target.value)}
            onBlur={blur('password')}
            error={show('password')}
            maxLength={PASSWORD_MAX}
            aria-describedby="cadastro-senha-forca"
            required
          />
          <PasswordStrengthMeter id="cadastro-senha-forca" password={values.password} />
        </div>

        <div>
          <PasswordField
            id={FIELD_IDS.confirm}
            label="Confirmar senha"
            icon={Lock}
            autoComplete="new-password"
            placeholder="Repita a senha"
            value={values.confirm}
            onChange={(e) => set('confirm', e.target.value)}
            onBlur={blur('confirm')}
            error={show('confirm')}
            maxLength={PASSWORD_MAX}
            required
          />
          {values.confirm.length > 0 && !show('confirm') && (
            <p
              className={`mt-2 flex items-center gap-1.5 text-[13px] ${confirmMatches ? 'text-opportunity' : 'text-warm-gray'}`}
              aria-live="polite"
            >
              {confirmMatches ? (
                <CircleCheck size={15} aria-hidden="true" />
              ) : (
                <CircleX size={15} aria-hidden="true" />
              )}
              {confirmMatches ? 'As senhas são iguais' : 'As senhas ainda não são iguais'}
            </p>
          )}
        </div>

        <div className="space-y-4 border-t border-line pt-6">
          <Checkbox
            id={FIELD_IDS.terms}
            checked={values.terms}
            onChange={(e) => {
              set('terms', e.target.checked)
              setTouched((t) => ({ ...t, terms: true }))
            }}
            error={show('terms')}
            required
          >
            Li e aceito os{' '}
            <Link to="/termos" target="_blank" className="font-medium text-gold underline-offset-4 hover:underline">
              Termos de Uso
            </Link>{' '}
            e a{' '}
            <Link to="/privacidade" target="_blank" className="font-medium text-gold underline-offset-4 hover:underline">
              Política de Privacidade
            </Link>
            , incluindo o uso dos meus dados para criar a conta e validar o código do curso, conforme a LGPD.
          </Checkbox>
          <Checkbox id="cadastro-novidades" checked={values.marketing} onChange={(e) => set('marketing', e.target.checked)}>
            Quero receber por e-mail novidades da Apex Academy e do Apex Leilões. <span className="text-warm-gray">(opcional)</span>
          </Checkbox>
        </div>

        {shield.fields}

        <div className="pt-2">
          <SubmitButton loading={loading} loadingLabel="Criando conta…">
            Confirmar e aceitar
            <ArrowRight size={18} className="arrow" aria-hidden="true" />
          </SubmitButton>
        </div>
      </form>

      <p className="mt-8 text-center text-[14px] text-warm-gray">
        Já tem conta?{' '}
        <Link to={loginHref} className="link-draw font-medium text-gold">
          Entrar
        </Link>
      </p>

      <PrototypeNote>os dados ficam só neste navegador e nenhum e-mail é enviado.</PrototypeNote>
    </div>
  )
}
