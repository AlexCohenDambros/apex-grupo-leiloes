export type Plan = 'professional' | 'mastermind'

/** pending: cadastrou e falta o código · active: acesso liberado · suspended: reembolso ou estorno. */
export type AccountStatus = 'pending' | 'active' | 'suspended'

export interface SessionUser {
  id: string
  email: string
  firstName: string
  lastName: string
  birthDate: string | null
  status: AccountStatus
  plan: Plan | null
  termsVersion: string | null
  termsAcceptedAt: string | null
  marketingOptIn: boolean
  createdAt: string
  activatedAt: string | null
}

export interface SignUpInput {
  email: string
  password: string
  firstName: string
  lastName: string
  /** aaaa-mm-dd */
  birthDate: string
  acceptedTerms: boolean
  marketingOptIn: boolean
}

export interface SignUpResult {
  /** null quando o Supabase exige confirmar o e-mail antes de criar a sessão. */
  user: SessionUser | null
  needsEmailConfirmation: boolean
}

export type AuthErrorCode =
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'email_taken'
  | 'weak_password'
  | 'same_password'
  | 'rate_limited'
  | 'invalid_email'
  | 'invalid_code'
  | 'too_many_attempts'
  | 'already_active'
  | 'account_suspended'
  | 'session_expired'
  | 'signup_rejected'
  | 'captcha_failed'
  | 'recovery_link_invalid'
  | 'network'
  | 'unknown'

export class AuthError extends Error {
  override name = 'AuthError'
  readonly code: AuthErrorCode
  constructor(message: string, code: AuthErrorCode = 'unknown') {
    super(message)
    this.code = code
  }
}

/**
 * Token do CAPTCHA (Cloudflare Turnstile), conferido pelo Supabase Auth no cadastro, no login,
 * no pedido de nova senha e no reenvio da confirmação. null/undefined quando o CAPTCHA está desligado.
 */
export type CaptchaToken = string | null | undefined

/** Contrato comum entre a autenticação simulada e a do Supabase. As telas só conhecem isto. */
export interface AuthBackend {
  readonly mode: 'mock' | 'supabase'
  /** Usuário conhecido sem esperar (simulação). undefined = ainda precisa carregar. */
  initialUser(): SessionUser | null | undefined
  loadUser(): Promise<SessionUser | null>
  /**
   * onChange: entrou, saiu, renovou o token. onRecovery: o link de nova senha abriu uma sessão de
   * recuperação (evento PASSWORD_RECOVERY do Supabase), em qualquer página do site.
   */
  subscribe(onChange: (user: SessionUser | null) => void, onRecovery?: () => void): () => void
  /** true quando a sessão de recuperação abriu antes de alguém se inscrever em subscribe(). */
  recoveryPending(): boolean
  signIn(email: string, password: string, captchaToken?: CaptchaToken): Promise<SessionUser>
  signUp(input: SignUpInput, captchaToken?: CaptchaToken): Promise<SignUpResult>
  activate(code: string): Promise<SessionUser>
  resendConfirmation(email: string, captchaToken?: CaptchaToken): Promise<void>
  /** Mesma resposta exista ou não a conta: nunca revela quais e-mails estão cadastrados. */
  requestPasswordReset(email: string, captchaToken?: CaptchaToken): Promise<void>
  /** Troca o token do link de nova senha (?token_hash=…&type=recovery) por uma sessão de recuperação. */
  verifyRecoveryToken(tokenHash: string): Promise<SessionUser>
  /** Grava a nova senha (precisa de sessão) e encerra as outras sessões da conta. */
  resetPassword(password: string): Promise<void>
  signOut(): Promise<void>
  /** Só na simulação: o link que o e-mail de nova senha teria, para a demonstração. */
  demoRecoveryLink?(): string | null
}

/** Versão dos Termos e da Política aceita no cadastro (guardada com a data, como prova do aceite). */
export const TERMS_VERSION = 'minuta-2026-11'

export const PLAN_LABEL: Record<Plan, string> = {
  professional: 'Leilões Professional',
  mastermind: 'Leilões Mastermind',
}
