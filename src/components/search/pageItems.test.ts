import { describe, expect, it } from 'vitest'
import { pageItems } from './pageItems'

describe('pageItems', () => {
  it('mostra todas as páginas quando são poucas', () => {
    expect(pageItems(1, 1)).toEqual([1])
    expect(pageItems(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7])
  })
  it('usa reticências no meio de muitas páginas', () => {
    expect(pageItems(6, 20)).toEqual([1, 'gap', 5, 6, 7, 'gap', 20])
  })
  it('perto das pontas, não esconde uma página só atrás de reticências', () => {
    expect(pageItems(1, 20)).toEqual([1, 2, 'gap', 20])
    expect(pageItems(4, 20)).toEqual([1, 2, 3, 4, 5, 'gap', 20])
    expect(pageItems(20, 20)).toEqual([1, 'gap', 19, 20])
    expect(pageItems(17, 20)).toEqual([1, 'gap', 16, 17, 18, 19, 20])
  })
  it('sem vizinhos (celular), mostra só primeira, atual e última', () => {
    expect(pageItems(10, 20, 0)).toEqual([1, 'gap', 10, 'gap', 20])
    expect(pageItems(3, 5, 0)).toEqual([1, 2, 3, 4, 5])
  })
  it('corrige página fora do intervalo', () => {
    expect(pageItems(99, 20)).toEqual([1, 'gap', 19, 20])
    expect(pageItems(0, 0)).toEqual([])
  })
})
