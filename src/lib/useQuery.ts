import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Leitura assíncrona com cache curto em memória:
 * - voltar a uma página já vista não busca de novo enquanto o cache vale (ttl);
 * - trocar de filtro cancela a requisição anterior (AbortController);
 * - `prefetch` aquece a próxima página antes do clique.
 * O cache é apagado ao sair da conta (clearQueryCache), para não misturar contas.
 */

type Fetcher<T> = (signal: AbortSignal) => Promise<T>

interface Entry {
  data: unknown
  at: number
}

const cache = new Map<string, Entry>()
const MAX_ENTRIES = 120

function readFresh<T>(key: string, ttlMs: number): T | undefined {
  const e = cache.get(key)
  if (!e) return undefined
  if (Date.now() - e.at > ttlMs) {
    cache.delete(key)
    return undefined
  }
  return e.data as T
}

function write(key: string, data: unknown) {
  cache.delete(key)
  cache.set(key, { data, at: Date.now() })
  // Mantém só as entradas mais recentes.
  while (cache.size > MAX_ENTRIES) {
    const oldest = cache.keys().next().value
    if (oldest === undefined) break
    cache.delete(oldest)
  }
}

export function clearQueryCache() {
  cache.clear()
}

const inflightPrefetch = new Set<string>()

export function prefetch<T>(key: string, fetcher: Fetcher<T>, ttlMs = 60_000): void {
  if (readFresh(key, ttlMs) !== undefined || inflightPrefetch.has(key)) return
  inflightPrefetch.add(key)
  fetcher(new AbortController().signal)
    .then((data) => write(key, data))
    .catch(() => undefined)
    .finally(() => inflightPrefetch.delete(key))
}

interface State<T> {
  key: string | null
  data: T | undefined
  error: Error | null
  loading: boolean
}

export interface QueryResult<T> {
  data: T | undefined
  error: Error | null
  /** Buscando dados para a chave atual. */
  loading: boolean
  /** Os dados exibidos são da chave anterior (com keepPrevious), enquanto a nova carrega. */
  stale: boolean
  reload: () => void
}

export function useQuery<T>(
  key: string | null,
  fetcher: Fetcher<T>,
  { ttlMs = 60_000, keepPrevious = false }: { ttlMs?: number; keepPrevious?: boolean } = {},
): QueryResult<T> {
  const [state, setState] = useState<State<T>>(() => {
    const cached = key ? readFresh<T>(key, ttlMs) : undefined
    return { key, data: cached, error: null, loading: key !== null && cached === undefined }
  })
  const [nonce, setNonce] = useState(0)
  const fetcherRef = useRef(fetcher)
  useEffect(() => {
    fetcherRef.current = fetcher
  })

  useEffect(() => {
    if (key === null) return
    const cached = readFresh<T>(key, ttlMs)
    if (cached !== undefined) {
      setState({ key, data: cached, error: null, loading: false })
      return
    }
    const ctrl = new AbortController()
    setState((s) => ({ key, data: keepPrevious ? s.data : undefined, error: null, loading: true }))
    fetcherRef.current(ctrl.signal).then(
      (data) => {
        write(key, data)
        if (!ctrl.signal.aborted) setState({ key, data, error: null, loading: false })
      },
      (err: unknown) => {
        if (ctrl.signal.aborted || (err instanceof DOMException && err.name === 'AbortError')) return
        setState((s) => ({
          key,
          data: keepPrevious ? s.data : undefined,
          error: err instanceof Error ? err : new Error(String(err)),
          loading: false,
        }))
      },
    )
    return () => ctrl.abort()
  }, [key, nonce, ttlMs, keepPrevious])

  const reload = useCallback(() => {
    if (key) cache.delete(key)
    setNonce((n) => n + 1)
  }, [key])

  // Troca de chave com dado já em cache: mostra na hora, sem piscar o carregamento.
  if (key !== null && state.key !== key) {
    const cached = readFresh<T>(key, ttlMs)
    if (cached !== undefined) return { data: cached, error: null, loading: false, stale: false, reload }
    return { data: keepPrevious ? state.data : undefined, error: null, loading: true, stale: keepPrevious && state.data !== undefined, reload }
  }
  return {
    data: state.data,
    error: state.error,
    loading: state.loading,
    stale: state.loading && state.data !== undefined,
    reload,
  }
}
