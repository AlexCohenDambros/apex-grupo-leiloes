import { createContext, useContext } from 'react'
import type { SessionUser, SignUpInput } from './mockAuth'

export type AuthStatus = 'guest' | 'pending' | 'active'

export interface AuthContextValue {
  user: SessionUser | null
  /** guest: sem conta · pending: cadastro feito, falta o código · active: acesso liberado. */
  status: AuthStatus
  signIn: (email: string, password: string) => Promise<SessionUser>
  signUp: (input: SignUpInput) => Promise<SessionUser>
  activate: (code: string) => Promise<SessionUser>
  requestPasswordReset: (email: string) => Promise<void>
  resetPassword: (password: string) => Promise<void>
  signOut: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>')
  return ctx
}
