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

/** Contrato comum entre a autenticação simulada e a do Supabase. As telas só conhecem isto. */
export interface AuthBackend {
  readonly mode: 'mock' | 'supabase'
  /** Usuário conhecido sem esperar (simulação). undefined = ainda precisa carregar. */
  initialUser(): SessionUser | null | undefined
  loadUser(): Promise<SessionUser | null>
  subscribe(onChange: (user: SessionUser | null) => void): () => void
  signIn(email: string, password: string): Promise<SessionUser>
  signUp(input: SignUpInput): Promise<SignUpResult>
  activate(code: string): Promise<SessionUser>
  resendConfirmation(email: string): Promise<void>
  requestPasswordReset(email: string): Promise<void>
  resetPassword(password: string): Promise<void>
  signOut(): Promise<void>
}

/** Versão dos Termos e da Política aceita no cadastro (guardada com a data, como prova do aceite). */
export const TERMS_VERSION = 'minuta-2026-11'

export const PLAN_LABEL: Record<Plan, string> = {
  professional: 'Leilões Professional',
  mastermind: 'Leilões Mastermind',
}
