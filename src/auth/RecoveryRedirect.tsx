import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { isRecoveryTokenLink, parseAuthLink } from '@/lib/authLink'
import { useAuth } from './context'

const RESET_PATH = '/redefinir-senha'

/**
 * Leva à tela de nova senha quem chega por um link de recuperação em outra página. Acontece quando
 * a URL de /redefinir-senha não está nas Redirect URLs do Supabase e o link cai na Site URL:
 *  - com o modelo recomendado, a URL traz ?token_hash=…&type=recovery (vai junto para a tela);
 *  - com o modelo padrão (PKCE), o supabase-js abre a sessão e avisa com PASSWORD_RECOVERY.
 * Fica nos dois layouts (site e telas de conta). Só leva para um caminho fixo do próprio site.
 */
export function RecoveryRedirect() {
  const { passwordRecovery } = useAuth()
  const { pathname, search, hash } = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (pathname === RESET_PATH) return
    if (isRecoveryTokenLink(parseAuthLink(search, hash))) {
      navigate({ pathname: RESET_PATH, search, hash }, { replace: true })
    } else if (passwordRecovery) {
      navigate(RESET_PATH, { replace: true })
    }
  }, [pathname, search, hash, passwordRecovery, navigate])

  return null
}
