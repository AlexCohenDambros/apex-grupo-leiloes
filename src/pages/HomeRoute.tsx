import { useAuth } from '@/auth/context'
import { PageSkeleton } from '@/components/ui/PageSkeleton'
import HomePage from './HomePage'
import LandingPage from './LandingPage'

/** "/" mostra a busca para quem tem acesso liberado e a página informativa para os demais. */
export default function HomeRoute() {
  const { status } = useAuth()
  if (status === 'loading') return <PageSkeleton />
  return status === 'active' ? <HomePage /> : <LandingPage />
}
