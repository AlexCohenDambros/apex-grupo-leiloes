import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthContext, type AuthContextValue } from './context'
import { authBackend as api } from './backend'
import type { SessionUser } from './types'
import { clearQueryCache } from '@/lib/useQuery'

interface State {
  loading: boolean
  user: SessionUser | null
}

function initialState(): State {
  const user = api.initialUser()
  return user === undefined ? { loading: true, user: null } : { loading: false, user }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initialState)

  useEffect(() => {
    let alive = true
    const apply = (user: SessionUser | null) => alive && setState({ loading: false, user })
    api.loadUser().then(apply, () => apply(null))
    // Entrar, sair, renovar o token ou abrir um link de e-mail (em qualquer aba) atualiza a sessão.
    const unsubscribe = api.subscribe(apply)
    return () => {
      alive = false
      unsubscribe()
    }
  }, [])

  const value = useMemo<AuthContextValue>(() => {
    const { loading, user } = state
    const set = (u: SessionUser | null) => setState({ loading: false, user: u })
    return {
      user,
      status: loading ? 'loading' : !user ? 'guest' : user.status === 'active' ? 'active' : 'pending',
      mode: api.mode,
      signIn: async (email, password) => {
        const u = await api.signIn(email, password)
        set(u)
        return u
      },
      signUp: async (input) => {
        const result = await api.signUp(input)
        if (result.user) set(result.user)
        return result
      },
      activate: async (code) => {
        const u = await api.activate(code)
        set(u)
        return u
      },
      resendConfirmation: api.resendConfirmation,
      requestPasswordReset: api.requestPasswordReset,
      resetPassword: api.resetPassword,
      signOut: async () => {
        await api.signOut()
        clearQueryCache()
        set(null)
      },
    }
  }, [state])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
