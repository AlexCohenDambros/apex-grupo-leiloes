import { createContext, useContext } from 'react'
import type { SessionUser, SignUpInput, SignUpResult } from './types'

/** loading: lendo a sessão salva · guest: sem conta · pending: falta o código (ou suspenso) · active: liberado. */
export type AuthStatus = 'loading' | 'guest' | 'pending' | 'active'

export interface AuthContextValue {
  user: SessionUser | null
  status: AuthStatus
  mode: 'mock' | 'supabase'
  signIn: (email: string, password: string) => Promise<SessionUser>
  signUp: (input: SignUpInput) => Promise<SignUpResult>
  activate: (code: string) => Promise<SessionUser>
  resendConfirmation: (email: string) => Promise<void>
  requestPasswordReset: (email: string) => Promise<void>
  resetPassword: (password: string) => Promise<void>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>')
  return ctx
}
