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
  const [passwordRecovery, setPasswordRecovery] = useState(() => api.recoveryPending())

  useEffect(() => {
    let alive = true
    const apply = (user: SessionUser | null) => alive && setState({ loading: false, user })
    api.loadUser().then(apply, () => apply(null))
    // Entrar, sair, renovar o token ou abrir um link de e-mail (em qualquer aba) atualiza a sessão.
    // O link de nova senha (evento PASSWORD_RECOVERY) leva à tela de nova senha, mesmo se cair em outra página.
    const unsubscribe = api.subscribe(apply, () => alive && setPasswordRecovery(true))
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
      passwordRecovery,
      signIn: async (email, password, captchaToken) => {
        const u = await api.signIn(email, password, captchaToken)
        set(u)
        return u
      },
      signUp: async (input, captchaToken) => {
        const result = await api.signUp(input, captchaToken)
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
      verifyRecoveryToken: async (tokenHash) => {
        const u = await api.verifyRecoveryToken(tokenHash)
        set(u)
        return u
      },
      resetPassword: api.resetPassword,
      acknowledgePasswordRecovery: () => setPasswordRecovery(false),
      signOut: async () => {
        await api.signOut()
        clearQueryCache()
        setPasswordRecovery(false)
        set(null)
      },
      demoRecoveryLink: () => api.demoRecoveryLink?.() ?? null,
    }
  }, [state, passwordRecovery])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
