import { useEffect } from 'react'

export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} | Apex Leilões` : 'Apex Leilões: imóveis em leilão no Paraná'
  }, [title])
}
