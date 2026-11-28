import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router'
import { safeRedirect } from '@/lib/validation'
import { useAuth } from './context'

function withRedirect(path: string, target: string): string {
  return target && target !== '/' ? `${path}?redirect=${encodeURIComponent(target)}` : path
}

/**
 * Áreas de aluno (busca, imóvel, saída para o leiloeiro, fontes).
 * No protótipo a trava é só no front; com Supabase, os dados também ficam protegidos
 * no banco (RLS e views só para usuários com plano ativo), que é o que vale de fato.
 */
export function RequireMember() {
  const { status } = useAuth()
  const { pathname, search, hash } = useLocation()
  const target = pathname + search + hash
  if (status === 'guest') return <Navigate to={withRedirect('/entrar', target)} replace />
  if (status === 'pending') return <Navigate to={withRedirect('/ativar', target)} replace />
  return <Outlet />
}

/**
 * Entrar, criar conta e recuperar senha. Quem já está logado segue adiante; é este guard
 * que leva o usuário ao destino logo depois do login (ou à ativação, depois do cadastro).
 */
export function GuestOnly() {
  const { status } = useAuth()
  const [params] = useSearchParams()
  const redirect = params.get('redirect')
  if (status === 'active') return <Navigate to={safeRedirect(redirect)} replace />
  if (status === 'pending') return <Navigate to={withRedirect('/ativar', safeRedirect(redirect))} replace />
  return <Outlet />
}
