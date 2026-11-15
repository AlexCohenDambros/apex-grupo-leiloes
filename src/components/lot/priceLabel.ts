import type { CurrentPrice } from '@/lib/pricing'

/** Rótulo que acompanha o preço vigente: "2ª praça", "Lance atual", "Venda direta". */
export function priceBasisLabel(price: CurrentPrice): string {
  switch (price.basis) {
    case 'lance-atual':
      return 'Lance atual'
    case 'praca':
      return price.round ? `${price.round.number}ª praça` : 'Praça'
    case 'venda-direta':
      return 'Venda direta'
    case 'sem-preco':
      return 'Sem praça futura'
  }
}
