import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthContext, type AuthContextValue } from './context'
import * as api from './mockAuth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState(() => api.readSessionUser())

  // Sair (ou entrar) em uma aba vale para as outras abas abertas.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === api.SESSION_KEY || e.key === api.USERS_KEY) setUser(api.readSessionUser())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status: user ? user.status : 'guest',
      signIn: async (email, password) => {
        const u = await api.signIn(email, password)
        setUser(u)
        return u
      },
      signUp: async (input) => {
        const u = await api.signUp(input)
        setUser(u)
        return u
      },
      activate: async (code) => {
        if (!user) throw new api.AuthError('Entre na sua conta para ativar o acesso.')
        const u = await api.activate(user.email, code)
        setUser(u)
        return u
      },
      requestPasswordReset: api.requestPasswordReset,
      resetPassword: api.resetPassword,
      signOut: () => {
        api.endSession()
        setUser(null)
      },
    }),
    [user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
