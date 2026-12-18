import { describe, expect, it } from 'vitest'
import { auctioneerDestination } from './destination'

const LOT = 'https://venda-imoveis.caixa.gov.br/sistema/detalhe-imovel.asp?hdnimovel=8444401'
const BASE = 'https://venda-imoveis.caixa.gov.br'

describe('auctioneerDestination', () => {
  it('prefere a página do lote à página inicial do leiloeiro', () => {
    expect(auctioneerDestination(LOT, BASE)).toEqual({ url: LOT, isLotPage: true })
  })

  it('cai na página inicial quando o lote não tem link', () => {
    expect(auctioneerDestination('', BASE)).toEqual({ url: `${BASE}/`, isLotPage: false })
    expect(auctioneerDestination(null, BASE)).toEqual({ url: `${BASE}/`, isLotPage: false })
  })

  it('recusa links que não são https', () => {
    expect(auctioneerDestination('http://exemplo.com.br/lote/1', BASE)).toEqual({ url: `${BASE}/`, isLotPage: false })
    expect(auctioneerDestination('javascript:alert(1)', BASE)).toEqual({ url: `${BASE}/`, isLotPage: false })
    expect(auctioneerDestination('nao e url', 'ftp://exemplo.com.br')).toBeNull()
  })

  it('sem nenhum link válido, não há destino', () => {
    expect(auctioneerDestination('', '')).toBeNull()
  })
})
