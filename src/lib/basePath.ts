/**
 * Caminho onde o site está publicado. É "/" no `npm run dev`, no build comum e na Vercel,
 * e "/apex-grupo-leiloes/" no GitHub Pages (`npm run build:pages`, via `vite build --base`).
 * Rotas internas (<Link>, navigate) não precisam disto: o roteador recebe o basename.
 * Use para o que sai do roteador: arquivos de public/ e links absolutos (e-mails do Supabase).
 */

/** Junta a base ("/" ou "/x/") com um caminho ("/img/a.jpg" ou "img/a.jpg"). */
export function joinBase(base: string, path: string): string {
  const b = base.endsWith('/') ? base : `${base}/`
  return `${b}${path.replace(/^\/+/, '')}`
}

/** Basename do roteador: "/apex-grupo-leiloes" (sem barra no fim) ou "/". */
export function toBasename(base: string): string {
  const trimmed = base.replace(/\/+$/, '')
  return trimmed === '' ? '/' : trimmed
}

const BASE = import.meta.env.BASE_URL

export const ROUTER_BASENAME = toBasename(BASE)

/** Endereço de um arquivo de public/, com a base: publicUrl('/img/a.jpg'). */
export const publicUrl = (path: string) => joinBase(BASE, path)

/** srcSet com a base em cada endereço: "/img/a.jpg 960w, /img/b.jpg 1280w". */
export const publicSrcSet = (srcSet: string) =>
  srcSet
    .split(',')
    .map((part) => {
      const [url = '', ...descriptor] = part.trim().split(/\s+/)
      return [publicUrl(url), ...descriptor].join(' ')
    })
    .join(', ')
