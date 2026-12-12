export type PageItem = number | 'gap'

/**
 * Números que aparecem na paginação: sempre a primeira e a última página,
 * a atual e `siblings` vizinhas de cada lado; o resto vira reticências.
 * Ex.: atual 6 de 20 → 1 … 5 6 7 … 20
 */
export function pageItems(current: number, count: number, siblings = 1): PageItem[] {
  if (count <= 0) return []
  const c = Math.min(Math.max(current, 1), count)
  // Até este total, mostra tudo (evita "1 … 3" quando caberia "1 2 3").
  if (count <= 5 + siblings * 2) return Array.from({ length: count }, (_, i) => i + 1)

  const start = Math.max(2, c - siblings)
  const end = Math.min(count - 1, c + siblings)
  const items: PageItem[] = [1]
  if (start > 2) items.push(start === 3 ? 2 : 'gap')
  for (let p = start; p <= end; p++) items.push(p)
  if (end < count - 1) items.push(end === count - 2 ? count - 1 : 'gap')
  items.push(count)
  return items
}
