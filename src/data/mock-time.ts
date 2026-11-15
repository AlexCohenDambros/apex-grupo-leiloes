/**
 * Datas dos dados fictícios são relativas ao momento em que o protótipo abre,
 * para que praças e contagens regressivas continuem fazendo sentido com o passar dos dias.
 */
export function at(daysFromNow: number, hour: number, minute = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + daysFromNow)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}
