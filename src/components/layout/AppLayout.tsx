import { Suspense } from 'react'
import { Outlet } from 'react-router'
import { SiteHeader } from './SiteHeader'
import { SiteFooter } from './SiteFooter'
import { ScrollManager } from './ScrollManager'
import { PageSkeleton } from '@/components/ui/PageSkeleton'

export function AppLayout() {
  return (
    <>
      <ScrollManager />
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
