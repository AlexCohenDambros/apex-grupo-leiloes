import { Suspense, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import { SiteHeader } from './SiteHeader'
import { SiteFooter } from './SiteFooter'
import { PageSkeleton } from '@/components/ui/PageSkeleton'

/** Volta ao topo a cada troca de página e respeita âncoras (#como-funciona). */
function ScrollManager() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)))
      if (el) {
        el.scrollIntoView()
        return
      }
    }
    window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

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
