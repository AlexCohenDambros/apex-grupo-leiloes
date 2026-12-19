import { createContext, useContext } from 'react'
import type { CaptchaToken, SessionUser, SignUpInput, SignUpResult } from './types'

/** loading: lendo a sessão salva · guest: sem conta · pending: falta o código (ou suspenso) · active: liberado. */
export type AuthStatus = 'loading' | 'guest' | 'pending' | 'active'

export interface AuthContextValue {
  user: SessionUser | null
  status: AuthStatus
  mode: 'mock' | 'supabase'
  /** O link de nova senha abriu uma sessão de recuperação: a tela /redefinir-senha precisa aparecer. */
  passwordRecovery: boolean
  signIn: (email: string, password: string, captchaToken?: CaptchaToken) => Promise<SessionUser>
  signUp: (input: SignUpInput, captchaToken?: CaptchaToken) => Promise<SignUpResult>
  activate: (code: string) => Promise<SessionUser>
  resendConfirmation: (email: string, captchaToken?: CaptchaToken) => Promise<void>
  requestPasswordReset: (email: string, captchaToken?: CaptchaToken) => Promise<void>
  verifyRecoveryToken: (tokenHash: string) => Promise<SessionUser>
  resetPassword: (password: string) => Promise<void>
  /** A tela de nova senha já está aberta: o site para de levar o aluno até ela. */
  acknowledgePasswordRecovery: () => void
  signOut: () => Promise<void>
  /** Só na simulação: link que o e-mail de nova senha teria. */
  demoRecoveryLink: () => string | null
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>')
  return ctx
}
