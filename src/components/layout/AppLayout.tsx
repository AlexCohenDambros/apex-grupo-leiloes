import { Suspense } from 'react'
import { Outlet } from 'react-router'
import { SiteHeader } from './SiteHeader'
import { SiteFooter } from './SiteFooter'
import { ScrollManager } from './ScrollManager'
import { PageSkeleton } from '@/components/ui/PageSkeleton'
import { RecoveryRedirect } from '@/auth/RecoveryRedirect'

export function AppLayout() {
  return (
    <>
      <ScrollManager />
      <RecoveryRedirect />
      <SiteHeader />
      <main id="conteudo" tabIndex={-1} className="outline-none">
        <Suspense fallback={<PageSkeleton />}>
          <Outlet />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  )
}
