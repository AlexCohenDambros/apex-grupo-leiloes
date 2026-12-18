import { describe, expect, it } from 'vitest'
import { joinBase, publicSrcSet, publicUrl, toBasename } from './basePath'

describe('joinBase', () => {
  it('na raiz, mantém o caminho', () => {
    expect(joinBase('/', '/img/a.jpg')).toBe('/img/a.jpg')
    expect(joinBase('/', 'ativar')).toBe('/ativar')
  })

  it('no GitHub Pages, põe o nome do repositório na frente', () => {
    expect(joinBase('/apex-grupo-leiloes/', '/img/a.jpg')).toBe('/apex-grupo-leiloes/img/a.jpg')
    expect(joinBase('/apex-grupo-leiloes', '/redefinir-senha')).toBe('/apex-grupo-leiloes/redefinir-senha')
  })
})

describe('toBasename', () => {
  it('tira a barra do fim e deixa "/" na raiz', () => {
    expect(toBasename('/apex-grupo-leiloes/')).toBe('/apex-grupo-leiloes')
    expect(toBasename('/')).toBe('/')
  })
})

describe('publicUrl e publicSrcSet (base "/" nos testes)', () => {
  it('não muda nada na raiz', () => {
    expect(publicUrl('/img/a.jpg')).toBe('/img/a.jpg')
    expect(publicSrcSet('/img/a-960.jpg 960w, /img/a.jpg 1920w')).toBe('/img/a-960.jpg 960w, /img/a.jpg 1920w')
  })
})
