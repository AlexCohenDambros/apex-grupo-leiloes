import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router'
import { safeRedirect } from '@/lib/validation'
import { useAuth } from './context'
import { PageSkeleton } from '@/components/ui/PageSkeleton'

function withRedirect(path: string, target: string): string {
  return target && target !== '/' ? `${path}?redirect=${encodeURIComponent(target)}` : path
}

/**
 * Áreas de aluno (busca, imóvel, saída para o leiloeiro, fontes).
 * A trava aqui é experiência de uso. A proteção real dos dados fica no banco (RLS):
 * quando os lotes forem para o Supabase, as views só respondem a perfis com status active.
 */
export function RequireMember() {
  const { status } = useAuth()
  const { pathname, search, hash } = useLocation()
  const target = pathname + search + hash
  if (status === 'loading') return <PageSkeleton />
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
  if (status === 'loading') return <div className="skeleton h-[420px]" />
  if (status === 'active') return <Navigate to={safeRedirect(redirect)} replace />
  if (status === 'pending') return <Navigate to={withRedirect('/ativar', safeRedirect(redirect))} replace />
  return <Outlet />
}
