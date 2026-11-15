import type { Source } from './types'
import { at } from './mock-time'

/**
 * Catálogo de fontes FICTÍCIO para o protótipo.
 * Os nomes são das fontes previstas no plano; status, números e datas são inventados
 * só para desenhar o painel e não refletem a situação real de nenhuma delas.
 */
export const mockSources: Source[] = [
  {
    id: 'caixa',
    name: 'Caixa',
    baseUrl: 'https://venda-imoveis.caixa.gov.br',
    platform: 'Portal próprio',
    method: 'Arquivo CSV por UF + página de detalhe',
    frequencyPerDay: 1,
    termsStatus: 'liberado',
    robotsStatus: 'liberado',
    active: true,
    lastSuccessAt: at(0, 6, 10),
    lastRun: { read: 1987, added: 23, changed: 41, removed: 12, parseErrorRate: 0.004 },
    clicks7d: 312,
    health: 'ok',
  },
  {
    id: 'nakakogue',
    name: 'Nakakogue Leilões',
    baseUrl: 'https://www.nakakogueleiloes.com.br',
    platform: 'softGT',
    method: 'HTML estático, paginação /lotes/consulta/N/',
    frequencyPerDay: 2,
    termsStatus: 'liberado',
    robotsStatus: 'liberado',
    active: true,
    lastSuccessAt: at(0, 7, 42),
    lastRun: { read: 214, added: 6, changed: 9, removed: 3, parseErrorRate: 0.009 },
    clicks7d: 148,
    health: 'ok',
  },
  {
    id: 'mega',
    name: 'Mega Leilões',
    baseUrl: 'https://www.megaleiloes.com.br',
    platform: 'Plataforma própria',
    method: 'HTML estático, ?ordem=&pagina=',
    frequencyPerDay: 2,
    termsStatus: 'liberado',
    robotsStatus: 'liberado',
    active: true,
    lastSuccessAt: at(0, 7, 5),
    lastRun: { read: 388, added: 11, changed: 17, removed: 2, parseErrorRate: 0.061 },
    clicks7d: 203,
    health: 'atencao',
  },
  {
    id: 'pgfn',
    name: 'PGFN Comprei',
    baseUrl: 'https://comprei.pgfn.gov.br',
    platform: 'Portal próprio',
    method: 'Páginas públicas (verificar exportação)',
    frequencyPerDay: 1,
    termsStatus: 'pendente',
    robotsStatus: 'pendente',
    active: false,
    lastSuccessAt: at(-30, 0, 0),
    lastRun: { read: 0, added: 0, changed: 0, removed: 0, parseErrorRate: 0 },
    clicks7d: 0,
    health: 'pausada',
  },
]
