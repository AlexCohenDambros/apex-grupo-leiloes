/**
 * Para onde o botão de saída leva o aluno: a página do lote gravada no banco (`lots.lot_url`).
 * A página inicial do leiloeiro (`sources.base_url`) só entra quando o lote não tem link.
 * Só aceita https; qualquer outra coisa é descartada (sem redirecionamento para esquemas estranhos).
 */
export interface Destination {
  url: string
  /** true quando leva à página do lote; false quando cai na página inicial do leiloeiro. */
  isLotPage: boolean
}

function safeHttps(raw: string | null | undefined): string | null {
  if (!raw) return null
  try {
    const url = new URL(raw.trim())
    return url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}

export function auctioneerDestination(lotUrl: string | null | undefined, baseUrl: string | null | undefined): Destination | null {
  const lot = safeHttps(lotUrl)
  if (lot) return { url: lot, isLotPage: true }
  const base = safeHttps(baseUrl)
  if (base) return { url: base, isLotPage: false }
  return null
}
