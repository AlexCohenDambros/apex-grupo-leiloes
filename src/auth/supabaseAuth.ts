import { publicUrl } from '@/lib/basePath'
import type { AuthError as SupabaseAuthError, SupabaseClient, User } from '@supabase/supabase-js'
import { normalizeEmail, normalizeName } from '@/lib/validation'
import {
  AuthError,
  TERMS_VERSION,
  type AuthBackend,
  type AuthErrorCode,
  type CaptchaToken,
  type Plan,
  type SessionUser,
} from './types'

/** Colunas de public.profiles (supabase/migrations/20261129000000_profiles_access_codes.sql). */
interface ProfileRow {
  first_name: string
  last_name: string
  birth_date: string | null
  status: SessionUser['status']
  plan: Plan | null
  terms_version: string | null
  terms_accepted_at: string | null
  marketing_opt_in: boolean
  created_at: string
  activated_at: string | null
}

const PROFILE_COLUMNS =
  'first_name, last_name, birth_date, status, plan, terms_version, terms_accepted_at, marketing_opt_in, created_at, activated_at'

const MESSAGES: Record<AuthErrorCode, string> = {
  invalid_credentials: 'E-mail ou senha incorretos.',
  email_not_confirmed: 'Confirme seu e-mail antes de entrar. Procure a mensagem do Apex Leilões na caixa de entrada ou no spam.',
  email_taken: 'Já existe uma conta com este e-mail. Entre com sua senha ou recupere o acesso.',
  weak_password: 'Esta senha foi recusada por ser fraca ou muito comum. Escolha outra.',
  same_password: 'A nova senha precisa ser diferente da atual.',
  rate_limited: 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente de novo.',
  invalid_email: 'Este e-mail não foi aceito. Confira o endereço.',
  invalid_code: 'Código inválido ou já utilizado. Confira se digitou igual ao e-mail da compra e se está usando o e-mail do comprador.',
  too_many_attempts: 'Muitas tentativas erradas. Espere 15 minutos para tentar de novo.',
  already_active: 'Sua conta já está ativa com este plano. O código não foi usado e continua disponível.',
  account_suspended: 'Seu acesso está suspenso por reembolso ou estorno da compra. Fale com o suporte da Apex Academy.',
  session_expired: 'Sua sessão expirou. Entre de novo para continuar.',
  signup_rejected: 'Não foi possível criar a conta. Confira a data de nascimento (18 anos ou mais) e o aceite dos termos.',
  captcha_failed: 'Não foi possível confirmar que você é uma pessoa. Aguarde a verificação de segurança terminar e tente de novo.',
  recovery_link_invalid: 'Este link de nova senha expirou ou já foi usado. Peça um novo.',
  network: 'Sem conexão com o servidor. Verifique sua internet e tente de novo.',
  unknown: 'Algo deu errado. Tente de novo em instantes.',
}

const fail = (code: AuthErrorCode): AuthError => new AuthError(MESSAGES[code], code)

/** Traduz os erros do Supabase Auth para mensagens em português, sem expor detalhes internos. */
function mapAuthError(error: SupabaseAuthError, context: 'signin' | 'signup' | 'reset' | 'other' = 'other'): AuthError {
  if (error.name === 'AuthRetryableFetchError' || error.status === 0) return fail('network')
  switch (error.code) {
    case 'captcha_failed':
      return fail('captcha_failed')
    case 'invalid_credentials':
      return fail('invalid_credentials')
    case 'email_not_confirmed':
      return fail('email_not_confirmed')
    case 'user_already_exists':
    case 'email_exists':
      return fail('email_taken')
    case 'weak_password':
      return fail('weak_password')
    case 'same_password':
      return fail('same_password')
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return fail('rate_limited')
    case 'email_address_invalid':
      return fail('invalid_email')
    case 'session_not_found':
    case 'refresh_token_not_found':
    case 'reauthentication_needed':
      return fail('session_expired')
    case 'otp_expired':
    case 'flow_state_expired':
    case 'flow_state_not_found':
    case 'bad_code_verifier':
      return fail('recovery_link_invalid')
  }
  if (error.status === 429) return fail('rate_limited')
  // O gatilho handle_new_user recusa o cadastro (idade, termos): o Supabase devolve erro 500.
  if (context === 'signup' && (error.status ?? 0) >= 500) return fail('signup_rejected')
  if (context === 'reset' && error.message?.toLowerCase().includes('session')) return fail('session_expired')
  return fail('unknown')
}

/** Só manda o token ao Supabase quando existe (CAPTCHA ligado). */
const captcha = (token: CaptchaToken) => (token ? { captchaToken: token } : {})

function fromMetadata(user: User): SessionUser {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>
  const str = (v: unknown) => (typeof v === 'string' ? v : '')
  return {
    id: user.id,
    email: user.email ?? '',
    firstName: str(meta.first_name),
    lastName: str(meta.last_name),
    birthDate: str(meta.birth_date) || null,
    status: 'pending',
    plan: null,
    termsVersion: str(meta.terms_version) || null,
    termsAcceptedAt: null,
    marketingOptIn: meta.marketing_opt_in === true,
    createdAt: user.created_at,
    activatedAt: null,
  }
}

export function createSupabaseBackend(supabase: SupabaseClient): AuthBackend {
  // O link de nova senha no fluxo PKCE (?code=…) é trocado pela sessão logo que o cliente nasce,
  // antes de a tela se inscrever. Este ouvinte, registrado na mesma hora, guarda o evento.
  let recovering = false
  const recoveryListeners = new Set<() => void>()
  supabase.auth.onAuthStateChange((event) => {
    if (event !== 'PASSWORD_RECOVERY') return
    recovering = true
    recoveryListeners.forEach((fn) => fn())
  })

  async function toSessionUser(user: User): Promise<SessionUser> {
    const { data, error } = await supabase.from('profiles').select(PROFILE_COLUMNS).eq('id', user.id).maybeSingle<ProfileRow>()
    // Sem perfil (ou sem conexão): trata como conta pendente; a ativação explica o problema.
    if (error || !data) return fromMetadata(user)
    return {
      id: user.id,
      email: user.email ?? '',
      firstName: data.first_name,
      lastName: data.last_name,
      birthDate: data.birth_date,
      status: data.status,
      plan: data.plan,
      termsVersion: data.terms_version,
      termsAcceptedAt: data.terms_accepted_at,
      marketingOptIn: data.marketing_opt_in,
      createdAt: data.created_at,
      activatedAt: data.activated_at,
    }
  }

  async function currentUser(): Promise<SessionUser | null> {
    const { data } = await supabase.auth.getSession()
    return data.session ? toSessionUser(data.session.user) : null
  }

  // Com a base do site (/apex-grupo-leiloes/ no GitHub Pages); a URL precisa estar nas Redirect URLs do Supabase.
  const redirectTo = (path: string) => `${window.location.origin}${publicUrl(path)}`

  return {
    mode: 'supabase',

    initialUser: () => undefined,

    loadUser: currentUser,

    recoveryPending: () => recovering,

    subscribe(onChange, onRecovery) {
      if (onRecovery) recoveryListeners.add(onRecovery)
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        // Não chamar o Supabase dentro do callback (a documentação alerta para travamento):
        // a leitura do perfil roda logo depois.
        setTimeout(() => {
          if (!session) onChange(null)
          else void toSessionUser(session.user).then(onChange)
        }, 0)
      })
      return () => {
        if (onRecovery) recoveryListeners.delete(onRecovery)
        data.subscription.unsubscribe()
      }
    },

    async signIn(email, password, captchaToken) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizeEmail(email),
        password,
        options: captcha(captchaToken),
      })
      if (error) throw mapAuthError(error, 'signin')
      return toSessionUser(data.user)
    },

    async signUp(input, captchaToken) {
      if (!input.acceptedTerms) throw fail('signup_rejected')
      const { data, error } = await supabase.auth.signUp({
        email: normalizeEmail(input.email),
        password: input.password,
        options: {
          ...captcha(captchaToken),
          emailRedirectTo: redirectTo('/ativar'),
          // Lidos pelo gatilho handle_new_user, que valida e cria o perfil.
          data: {
            first_name: normalizeName(input.firstName),
            last_name: normalizeName(input.lastName),
            birth_date: input.birthDate,
            terms_version: TERMS_VERSION,
            marketing_opt_in: input.marketingOptIn,
          },
        },
      })
      if (error) throw mapAuthError(error, 'signup')
      // Com confirmação de e-mail ligada, um e-mail já cadastrado volta sem identidades. A tela mostra
      // a mesma resposta de um cadastro novo ("confira seu e-mail"), para não revelar quem tem conta.
      if (data.session) return { user: await toSessionUser(data.session.user), needsEmailConfirmation: false }
      return { user: null, needsEmailConfirmation: true }
    },

    async activate(code) {
      const { data, error } = await supabase.rpc('redeem_access_code', { p_code: code })
      if (error) throw error.message?.toLowerCase().includes('fetch') ? fail('network') : fail('unknown')
      const result = data as { ok: boolean; error?: string } | null
      if (!result?.ok) {
        switch (result?.error) {
          case 'invalid_code':
          case 'too_many_attempts':
          case 'already_active':
          case 'account_suspended':
            throw fail(result.error)
          case 'not_authenticated':
            throw fail('session_expired')
          case 'email_not_confirmed':
            throw new AuthError(
              'Este código está ligado ao e-mail da compra. Confirme seu e-mail pelo link que enviamos e tente de novo.',
              'email_not_confirmed',
            )
          case 'profile_not_found':
            throw new AuthError('Não encontramos o perfil da sua conta. Saia e crie a conta de novo pelo site ou fale com o suporte.', 'unknown')
          default:
            throw fail('unknown')
        }
      }
      const user = await currentUser()
      if (!user) throw fail('session_expired')
      return user
    },

    async resendConfirmation(email, captchaToken) {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: normalizeEmail(email),
        options: { ...captcha(captchaToken), emailRedirectTo: redirectTo('/ativar') },
      })
      if (error) throw mapAuthError(error)
    },

    async requestPasswordReset(email, captchaToken) {
      // O link do e-mail volta para a tela de nova senha. A URL exata precisa estar nas
      // Redirect URLs do Supabase; senão o Supabase manda para a Site URL (README, "Nova senha").
      const { error } = await supabase.auth.resetPasswordForEmail(normalizeEmail(email), {
        ...captcha(captchaToken),
        redirectTo: redirectTo('/redefinir-senha'),
      })
      // Só falha de conexão ou de CAPTCHA aparece. O limite de envios do Supabase vale só para
      // contas que existem, então ele também é tratado como sucesso: a tela nunca revela se o e-mail existe.
      if (error) {
        const mapped = mapAuthError(error)
        if (mapped.code === 'network' || mapped.code === 'captcha_failed') throw mapped
      }
    },

    async verifyRecoveryToken(tokenHash) {
      const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' })
      if (error) {
        const mapped = mapAuthError(error)
        throw mapped.code === 'network' ? mapped : fail('recovery_link_invalid')
      }
      if (!data.user) throw fail('recovery_link_invalid')
      return toSessionUser(data.user)
    },

    async resetPassword(password) {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw mapAuthError(error, 'reset')
      recovering = false
      // Quem tinha a senha antiga (ou uma sessão roubada) sai dos outros aparelhos.
      await supabase.auth.signOut({ scope: 'others' }).catch(() => undefined)
    },

    async signOut() {
      // Sai só deste navegador; outras sessões do aluno continuam.
      await supabase.auth.signOut({ scope: 'local' })
    },
  }
}
