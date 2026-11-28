import { useAuth } from '@/auth/context'
import HomePage from './HomePage'
import LandingPage from './LandingPage'

/** "/" mostra a busca para quem tem acesso liberado e a página informativa para os demais. */
export default function HomeRoute() {
  const { status } = useAuth()
  return status === 'active' ? <HomePage /> : <LandingPage />
}
