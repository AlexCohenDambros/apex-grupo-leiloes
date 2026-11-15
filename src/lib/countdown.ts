const MIN = 60_000
const HOUR = 60 * MIN
const DAY = 24 * HOUR

/**
 * Texto da contagem regressiva até a praça. Só aparece quando faltam menos de 7 dias
 * (regra do card no plano); retorna null fora dessa janela.
 */
export function countdownLabel(target: Date, now: Date): string | null {
  const diff = target.getTime() - now.getTime()
  if (diff <= 0) return 'Praça em andamento'
  if (diff >= 7 * DAY) return null
  const d = Math.floor(diff / DAY)
  const h = Math.floor((diff % DAY) / HOUR)
  const m = Math.floor((diff % HOUR) / MIN)
  if (d > 0) return `Faltam ${d} d ${h} h`
  if (h > 0) return `Faltam ${h} h ${m} min`
  return `Faltam ${Math.max(m, 1)} min`
}
