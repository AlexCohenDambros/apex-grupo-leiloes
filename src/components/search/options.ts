export const PRICE_STEPS = [100_000, 150_000, 250_000, 400_000, 600_000, 1_000_000, 2_000_000]

export const DISCOUNT_STEPS = [20, 30, 40, 50]

export const ROUND_WINDOWS = [
  { days: 7, label: '7 dias' },
  { days: 15, label: '15 dias' },
  { days: 30, label: '30 dias' },
]

export function priceStepLabel(v: number): string {
  return v >= 1_000_000 ? `R$ ${v / 1_000_000} mi` : `R$ ${v / 1000} mil`
}
