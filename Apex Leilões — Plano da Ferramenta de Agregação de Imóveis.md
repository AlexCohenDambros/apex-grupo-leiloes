# Apex Leilões — Plano da Ferramenta de Agregação de Imóveis

Nov 9, 2026 

## Resumo executivo

O Apex Leilões, ferramenta do Grupo Apex, é um agregador que coleta todos os dias os imóveis publicados por leiloeiros e bancos, mostra um resumo padronizado de cada um e leva o usuário, com um clique, à página do lote no site do leiloeiro, onde o lance acontece. O modelo é o mesmo de Spy Leilões e Leilão Imóvel: a ferramenta não vende nem recebe lances.

**Decisões-chave**

- **A Caixa não tem API pública oficial.** O que existe é a lista oficial por estado (CSV) e as páginas públicas de cada imóvel. As "APIs da Caixa" vendidas em marketplaces são raspadores de terceiros sobre essas mesmas fontes. Usaremos as fontes diretas (detalhes na seção seguinte).
- **Caixa primeiro.** É o maior estoque de imóveis retomados do país e vem em arquivo estruturado, então dá o maior volume pelo menor esforço.
- **Um adaptador por plataforma, não por site.** Muitos leiloeiros usam o mesmo sistema white-label; um adaptador cobre todos os clientes daquela plataforma.
- **Mostrar pouco, linkar sempre.** O card exibe só os dados essenciais e o botão "Ver no leiloeiro". Isso reduz risco de direito autoral e mantém o leiloeiro como fonte oficial.
- **Respeitar bloqueios.** Site que bloqueia robôs ou proíbe coleta nos termos fica fora até haver acordo. Agregadores não são fonte.
- **Sem dados pessoais.** Só dados do imóvel. Nomes de executados e devedores nunca entram nas tabelas nem aparecem na interface; os snapshots brutos ficam restritos e são apagados em 30 dias (ver LGPD).

**Stack:** front em React com Vite (TypeScript, SPA) na Vercel; backend em Python num worker próprio em São Paulo, que faz coleta, normalização e IA; Supabase (Postgres + PostGIS, fila pgmq, Auth e Storage) na região São Paulo como banco e ponto de encontro dos dois. A coleta não roda na Vercel porque a política de uso dela proíbe scraping. Planos pagos: Vercel Pro e Supabase Pro, mais o servidor do worker. MVP com Caixa-PR + 2 leiloeiros em cerca de 5 a 8 semanas, incluindo 1 a 2 de validação (estimativa).

## A Caixa tem API?

Não há API pública oficial da Caixa para imóveis à venda; os canais oficiais são um arquivo por estado e as páginas públicas de cada imóvel. Na busca não apareceu documentação, portal de desenvolvedor nem dados abertos da Caixa para esse tema.

| Canal | O que é | Uso na ferramenta |
| --- | --- | --- |
| [Lista completa de imóveis](https://venda-imoveis.caixa.gov.br/sistema/download-lista.asp) | Download oficial por UF (ou "Todos"), com modalidade, endereço, preço, avaliação, desconto e link do imóvel | Fonte principal, 1 download por dia |
| Página de detalhe (`detalhe-imovel.asp?hdnimovel=<id>`) | Datas de leilão, formas de pagamento, regras de IPTU e condomínio, leiloeiro, foto | Enriquecimento só de imóveis novos ou alterados |
| PDFs de matrícula e edital (`/editais/...`) | Documentos oficiais do imóvel | Apenas link no card; leitura por IA na fase 3 |

**Como os agregadores fazem.** Os produtos vendidos como "API da Caixa" no marketplace Apify são raspadores de terceiros. Um deles descreve que [baixa a lista oficial do estado direto do CSV da Caixa](https://apify.com/leadercorp/caixa-leiloes-scraper.md) e depois visita a página de detalhe de cada imóvel. Outro informa que [lê a busca pública do portal, sem conta](https://apify.com/jungle_synthesizer/caixa-leilao-de-imoveis-scraper). O Leilão Imóvel exibe uma "Planilha Caixa" no menu, o que indica o mesmo caminho.

**Por que não contratar essas "APIs".** Elas cobram por uso, dependem de um desenvolvedor externo e fazem exatamente o que faremos internamente. Para um produto próprio, ir direto à fonte oficial é mais barato e mais confiável.

**O volume justifica a prioridade.** Um levantamento publicado em setembro/2026, com dados de junho, aponta a Caixa com [24.572 imóveis à venda](https://www.registrodeimoveis.org.br/bancos-mantem-cerca-de-r-10-bi-em-imoveis-retomados), contra 1.365 do Santander, 633 do Banco do Brasil e 434 do Bradesco. A Caixa distribui parte desses imóveis entre leiloeiros credenciados, então o mesmo imóvel também aparece no site do leiloeiro (ver deduplicação).

**A validar no início do projeto:** formato exato do arquivo (colunas, codificação, separador), frequência de atualização e se há limitação de acesso automatizado às páginas de detalhe.

## Escopo do produto

A ferramenta encontra, organiza e encaminha; a compra acontece sempre no site do leiloeiro.

**Quem acessa.** A ferramenta é exclusiva dos alunos dos planos Leilões Professional e Leilões Mastermind da Apex Academy (ver `Escopo_Apex_Academy_Leiloes.pdf`, seção 04). O Leilões Essencial não inclui o acesso.

- **Visitante:** vê só a página inicial informativa: o que é a ferramenta, alguns imóveis de exemplo, o curso, os planos e como liberar o acesso. Busca, resumo do imóvel, documentos e saída para o leiloeiro exigem conta ativa.
- **Cadastro em duas etapas:** (1) e-mail, senha forte (8+ caracteres com maiúscula, minúscula, número e símbolo), nome, sobrenome, data de nascimento (18+) e aceite dos Termos e da Política de Privacidade, com versão e data registradas; (2) código único recebido na compra. A conta só é ativada com um código válido.
- **Código de acesso:** gerado no servidor a partir do webhook da compra aprovada, não sequencial, vinculado à transação e ao plano, de uso único e intransferível. A validação acontece numa função do servidor, com limite de tentativas. Reembolso ou chargeback suspende o acesso.
- **Sessão:** quem entra continua conectado entre visitas até clicar em sair e confirmar. Há recuperação de senha por e-mail.

**O que faz**

- Coleta diária de imóveis nas fontes cadastradas, com registro de novidades, alterações de valor e mudanças de status.
- Busca com filtros: UF, cidade, bairro, tipo, faixa de preço (mínimo e máximo), modalidade, desconto mínimo, data da praça, aceita financiamento ou FGTS, fonte.
- Ordenação por preço, desconto, data do leilão, área, preço por m² e mais recentes.
- Card e página-resumo com os dados essenciais e o botão **Ver no leiloeiro**, que abre a página exata do lote.
- Mapa com os imóveis geolocalizados (fase 2).
- Favoritos, buscas salvas e alertas por e-mail ou WhatsApp quando entrar algo novo no filtro (fase 2).

**O que não faz**

- Não recebe lances, propostas nem pagamentos e não cadastra o usuário no leiloeiro.
- Não reproduz o edital, a descrição completa nem a galeria de fotos; exibe só o resumo e links para os documentos oficiais.
- Não dá parecer jurídico nem recomendação de compra.

**MVP (critério de pronto)**

- Imóveis da Caixa no PR e de 2 leiloeiros (Nakakogue e Mega Leilões) atualizados diariamente.
- Busca com filtros de tipo, cidade e faixa de preço e ordenação por preço.
- Botão "Ver no leiloeiro" funcionando em 100% dos cards.
- Lotes encerrados saem da busca na coleta seguinte; lotes removidos da fonte, em até 48 h.

## Referências: Spy Leilões e Leilão Imóvel

Os dois são agregadores, confirmado nas próprias declarações: nenhum conduz leilões, e o lance acontece no site do leiloeiro, exatamente o modelo deste plano.

|  | Spy Leilões | Leilão Imóvel |
| --- | --- | --- |
| O que declara ser | Plataforma de busca lançada em 2024, que se posiciona como [ponte entre leiloeiros e compradores](https://jornaldobras.com.br/noticia/115999/de-uma-dificuldade-pratica-ao-google-dos-leiloes-que-facilita-a-busca-por-imoveis) | Diz [não ser leiloeiro e apenas replicar os anúncios](https://www.reclameaqui.com.br/leilao-imovel/vazamento-de-dados-pessoais-nome-documentos-e-endereco-expostos-sem-autorizacao_Hv__3wps7czBxCSM/) como publicados pelos leiloeiros |
| Cobertura declarada | Quase 300 mil leilões cadastrados em 2025 | [Quase 500 leiloeiros e bancos](https://www.leilaoimovel.com.br/leilao-de-imoveis-tipo/agencia), com busca diária em mais de 400 leiloeiros |
| Como ganha dinheiro | Planos de assinatura e assessoria jurídica e financeira | [Portal da Digital Brokers](https://www.leilaoimovel.com.br/quem-somos), imobiliária com CRECI: assessoria, crédito e intermediação de imóveis Caixa |
| Práticas que adotamos | Busca por mapa e alertas por perfil | Mudança na origem refletida em até 24 h |

A receita dos dois vem de serviços em volta da busca, não da busca em si. Se o produto da Apex for público, vale decidir cedo se haverá assessoria ou intermediação, o que exige parceiros com CRECI e advogados.

## Fontes de dados e cobertura

A cobertura cresce em três camadas: Caixa por arquivo oficial, plataformas white-label de leilão (um adaptador para muitos leiloeiros) e leiloeiros com site próprio. Agregadores não são fonte.

| Prioridade | Fonte | Método | Observação |
| --- | --- | --- | --- |
| 1 | Caixa | Arquivo oficial por UF + página de detalhe | Maior volume; estruturado |
| 2 | [Nakakogue](https://www.nakakogueleiloes.com.br/lotes/consulta/1/) | HTML estático, paginação `/lotes/consulta/N/` | Leiloeiro de Curitiba; site feito na plataforma softGT |
| 2 | [Mega Leilões](https://www.megaleiloes.com.br/imoveis/apartamentos/pr) | HTML estático, `?ordem=&pagina=` | Traz lotes de Bradesco, Itaú, Santander, Sicoob e outros |
| 3 | Plataformas white-label | Um adaptador por plataforma | Ex.: arquivos de vários leiloeiros servidos pelo mesmo domínio `static.suporteleiloes.com.br` |
| 3 | Demais leiloeiros do PR, depois SC/SP | Adaptador próprio quando o site for exclusivo | Catálogo montado a partir da lista oficial da Junta Comercial |
| 4 | [PGFN Comprei](https://comprei.pgfn.gov.br/) | Páginas públicas (verificar se há exportação) | Imóveis penhorados pela União |
| 5 | Diário do Registro de Imóveis Eletrônico | Leitura de editais com IA | Antecipa leilões extrajudiciais; opcional |
| — | Spy Leilões, Leilão Imóvel | Não usar | Concorrentes; agregam as mesmas fontes acima |

**Catálogo de fontes.** Cada fonte vira um registro com nome, URL, plataforma, adaptador, frequência, status dos termos de uso e do robots.txt e data da última coleta bem-sucedida. Adicionar um leiloeiro que usa uma plataforma já suportada deve ser só cadastro, sem código novo.

**Como descobrir leiloeiros.** A Junta Comercial de cada estado publica a lista de leiloeiros oficiais; a JUCEPAR é o ponto de partida no PR. Os editais da Caixa e as páginas de detalhe também informam o site do leiloeiro responsável, o que ajuda a priorizar quem tem mais volume.

**Meta de cobertura.** O Spy Leilões exibia [2.186 imóveis ativos no PR](https://spyleiloes.com.br/imoveis-leilao/pr) em 9/11/2026. Esse número público serve de referência: meta de 60% dele ao fim da fase 2 e 90% ao fim da fase 3 (metas propostas).

## Arquitetura técnica

São três peças com papéis separados: o worker Python coleta, o Supabase guarda e a Vercel exibe. O pg\_cron enfileira as coletas, o worker consome a fila, normaliza e grava no banco; o front em React (Vite) só lê o banco, e o clique em Ver no leiloeiro leva o usuário até a página do lote. A coleta não roda na Vercel por causa dos termos dela (seção jurídica).

&#91;embedded content: arquitetura · worker Python, Supabase e Vercel\]

O monitoramento (seção Operação e qualidade) acompanha coleta e normalização e pausa fontes com erro.

## Coleta

A coleta é determinística e roda em duas passadas: uma listagem barata de todos os lotes e um detalhamento só dos lotes novos ou alterados.

**Contrato do adaptador.** Todo adaptador implementa a mesma interface e devolve o mesmo esquema:

- `list_lots(source)` → itens da listagem (id externo, URL, título, valores, status).
- `fetch_detail(lot)` → conteúdo bruto da página do lote.
- `parse(raw)` → objeto `Lot` validado por esquema (pydantic), já no esquema canônico.

**Detecção de mudanças.** Cada lote recebe um hash dos campos da listagem (valores, datas, status, título) somado à versão do parser. Hash igual ao da última coleta: nada a fazer. Hash diferente: busca o detalhe, grava a versão nova e registra o histórico de preço e status. Isso mantém baixo o número de requisições e de chamadas de IA.

- Campos que só existem no detalhe (no caso da Caixa: datas de praça, leiloeiro, regras de pagamento) não mudam o hash da listagem. Como rede de segurança, cada lote ativo tem o detalhe revisitado pelo menos 1 vez por semana, de forma escalonada, além da rotina de 6 h para praças próximas.
- Quando a versão do parser muda, o hash muda junto e os lotes passam a ser reprocessados a partir dos snapshots brutos guardados, sem baixar as páginas de novo.

**Agendamento**

| Fonte | Listagem | Detalhe |
| --- | --- | --- |
| Caixa | 1x por dia, de madrugada | Só novos ou alterados |
| Leiloeiros | 1x a 2x por dia | Só novos ou alterados |
| Lotes com praça em até 48 h | A cada 6 h | Status e lance atual |

**Execução no worker Python.** O backend é um serviço Python 3.12 em container, rodando continuamente num servidor em São Paulo (por exemplo AWS sa-east-1), sem limite de tempo por execução:

1. Jobs do pg\_cron abrem, 1x por dia por fonte, um registro em `crawl_runs` e enfileiram a primeira página da listagem. O número de páginas não é conhecido de antemão, então é o worker que enfileira a página seguinte enquanto houver resultados. O arquivo da Caixa é baixado inteiro pelo worker e salvo no Storage antes de ser processado.
2. O worker lê a fila pgmq pela conexão com o Postgres, com timeout de visibilidade, e processa de forma assíncrona (asyncio + httpx). A conexão passa pelo pooler do Supabase (Supavisor), porque a conexão direta é só IPv6, e usa um papel de banco próprio (`worker`) com permissão apenas nas tabelas de coleta, filas e bucket de snapshots. Nunca usa o superusuário `postgres`.
3. Job concluído é apagado; job que falha volta à fila quando o timeout expira. Depois de 5 tentativas vai para o arquivo da fila e gera alerta.
4. Páginas de detalhe são enfileiradas pela listagem, só para lotes novos ou alterados.

O limite de uma requisição por vez em cada fonte vale também entre vários workers. Por isso ele fica no Postgres, e não em memória: uma tabela `domain_rate_limits` guarda `next_allowed_at` por domínio e é reservada com `SELECT … FOR UPDATE SKIP LOCKED`, ou com advisory lock. Um semáforo em memória só protegeria um processo. O serviço tem reinício automático e grava um heartbeat no banco a cada minuto. Segredos ficam em variáveis de ambiente do servidor, nunca no repositório.

**Carga inicial.** Com 1 requisição a cada 2 a 5 s, o primeiro detalhamento da Caixa-PR (cerca de 2 a 3 mil imóveis, a confirmar na fase 0) leva de 2 a 4 h. A Caixa nacional (cerca de 24,5 mil) levaria cerca de 1 dia. Expandir de região exige planejar essa carga.

**Ciclo de vida do lote.** Um lote que some da listagem em 2 coletas **completas** seguidas é marcado como removido e sai da busca. Uma coleta só conta como completa quando chega ao fim da paginação sem bloqueio (403/429), com falhas de parse abaixo de 5% e sem queda de volume acima de 30%. Isso evita que uma coleta quebrada apague em massa os lotes ativos. A marcação é feita pelo worker ao fechar a execução em `crawl_runs`, e não por um job de horário fixo, que não sabe se a coleta terminou bem. Status do leiloeiro (aberto, suspenso, vendido, encerrado) são mapeados para um conjunto padrão.

**Coleta educada (regras fixas)**

- Verifica o robots.txt e os termos de uso antes de ativar uma fonte; o status fica registrado no catálogo.
- User-agent identificado, com nome da ferramenta e e-mail de contato.
- No máximo 1 requisição simultânea por domínio, com intervalo de 2 a 5 s, e recuo exponencial em respostas 429 ou 503.
- Cache com ETag e If-Modified-Since quando o servidor suportar.
- Sem proxies rotativos, sem quebra de CAPTCHA e sem navegador disfarçado. Navegador headless (Playwright) só para sites que exibem os lotes via JavaScript e cujos termos permitem a coleta; entra na fase 2.

**Armazenamento bruto.** O HTML ou CSV original de cada coleta fica guardado por 30 dias em um bucket privado do Supabase Storage. Serve para reprocessar quando um parser muda e para auditoria. Esses arquivos podem conter dados pessoais vindos da fonte, como o nome de um executado numa página de detalhe. Por isso só o papel `worker` e os administradores acessam o bucket, a retenção de 30 dias é aplicada automaticamente e esse tratamento fica documentado na seção de LGPD.

## Modelo de dados

O centro do modelo é a separação entre **lote** (um anúncio em uma fonte) e **imóvel** (o bem físico). Um imóvel pode ter vários lotes, por exemplo na lista da Caixa e no site do leiloeiro que conduz o leilão.

| Tabela | Conteúdo | Campos principais |
| --- | --- | --- |
| `sources` | Catálogo de fontes | nome, url\_base, plataforma, adaptador, frequência, status\_termos, status\_robots, ativo, última\_coleta\_ok |
| `lots` | Anúncio normalizado | source\_id, external\_id, url\_lote, property\_id, título, tipo, uf, cidade, bairro, endereço, cep, lat, lon, área\_privativa\_m2, área\_total\_m2, quartos, vagas, modalidade, comitente, valor\_avaliação, preço\_vigente, desconto\_pct, lance\_atual, status, aceita\_financiamento, aceita\_fgts, ocupação, flags\_risco, content\_hash, first\_seen\_at, last\_seen\_at |
| `lot_rounds` | Praças do leilão | lot\_id, número (1ª, 2ª), data\_hora, valor\_mínimo |
| `lot_documents` | Links oficiais | lot\_id, tipo (edital, matrícula, laudo), url |
| `lot_history` | Histórico | lot\_id, data, campo, valor\_anterior, valor\_novo |
| `properties` | Imóvel deduplicado | endereço\_normalizado, cep, matrícula, cartório, área, lat, lon |
| `crawl_runs` | Execuções | source\_id, início, fim, lotes\_lidos, novos, alterados, removidos, erros, completa, parser\_version |
| `raw_snapshots` | Índice dos arquivos brutos | crawl\_run\_id, url, caminho\_storage, http\_status, etag, coletado\_em, expira\_em |
| `review_queue` | Lotes em revisão | lot\_id, motivo (preço ou data sem regra, dedup fraca, IA de reserva), status, revisado\_por |
| `clicks` | Cliques em Ver no leiloeiro | lot\_id, source\_id, criado\_em, user\_id (opcional); sem IP bruto |
| `domain_rate_limits` | Controle de ritmo por domínio | domínio, next\_allowed\_at, pausado\_até |
| `municipios` | Tabela do IBGE | código\_ibge, nome, nome\_normalizado, uf |
| `profiles` | Conta e papel (fase 1, por causa do admin) | user\_id, papel (admin, membro) |
| `saved_searches`, `favorites`, `alerts` | Conta do usuário (fase 2) | filtros em JSON, canal do alerta, frequência |

Datas e horários são gravados em `timestamptz`, interpretando a hora da fonte no fuso `America/Sao_Paulo`. Valores monetários usam `numeric(14,2)`, nunca ponto flutuante.

**Preço vigente.** É o campo usado para filtrar e ordenar: o lance atual quando maior que zero; senão, o valor mínimo da praça em andamento ou da próxima. Sem isso, um imóvel na 2ª praça com 50% de desconto apareceria pelo valor da 1ª. Esse valor muda com o tempo, sem nova coleta: quando a 1ª praça passa, vale a 2ª. Por isso um job do pg\_cron o recalcula de hora em hora para os lotes cuja praça acabou de passar, e não só na gravação.

**Desconto.** Calculado como `1 − preço_vigente / valor_avaliação`, sempre pela ferramenta, para que todas as fontes sigam a mesma regra. Sem avaliação, ou com avaliação zero, o desconto fica vazio em vez de virar 100%.

**Índices.** PostGIS para busca por mapa e raio, pg\_trgm para busca textual e deduplicação, e índices compostos em (uf, cidade, tipo, preço\_vigente) e (status, data da próxima praça).

**No Supabase**

- Extensões: PostGIS, pg\_trgm, pgmq (filas) e pg\_cron (agendamento), todas disponíveis na [lista de extensões do Supabase](https://supabase.com/docs/guides/database/extensions/pgmq).
- Usuários ficam no Supabase Auth; `profiles`, `saved_searches`, `favorites` e `alerts` referenciam `auth.users`. O papel de admin fica em `profiles` (ou em `app_metadata`), nunca em `user_metadata`, que o próprio usuário pode alterar.
- RLS em todas as tabelas. Os papéis `anon` e `authenticated` não têm acesso direto a `lots` nem às tabelas internas. A leitura passa por funções `security definer` que conferem se o perfil está ativo (`search_lots`, `get_lot`, `get_lot_filter_options`, `get_source_health`) e expõem só colunas públicas, sem hash nem campos de revisão; visitantes só chamam `get_lot_stats` (números agregados) e `get_showcase_lots` (3 exemplos, sem link). Isso substitui a view `public_lots` prevista antes: a função permite paginar, contar e recalcular o preço vencido numa única chamada. Cada usuário lê e grava só os próprios favoritos e buscas. A escrita nos lotes é feita só pelo sistema de coleta, pela função `upsert_lot`, com o papel `apex_worker`. Nenhuma credencial privilegiada (a chave `service_role` ou a senha do banco) vai para a Vercel.
- Enquanto a ferramenta for interna: cadastro aberto desligado, contas só por convite e `public_lots` legível apenas por `authenticated`. Abrir ao público é liberar a leitura para `anon`, sem refazer a modelagem.
- Filas: `crawl_listing` (páginas de listagem) e `crawl_detail` (páginas de lote).
- Jobs do pg\_cron, além de abrir as coletas: recalcular o preço vigente dos lotes cuja praça passou, apagar snapshots com mais de 30 dias e recalcular estatísticas de preço por m². A marcação de removidos é feita pelo worker (ver Ciclo de vida do lote).
- Migrações versionadas no repositório (Supabase CLI), nunca alteradas pelo painel em produção.

## Normalização, deduplicação e IA

Regras resolvem a maior parte da normalização; a IA entra só no texto livre que as regras não cobrem e apenas em lotes novos ou alterados.

**Normalização por regras**

- Valores em reais, datas e áreas convertidos a partir dos formatos brasileiros ("R$ 1.376.245,13", "11/11/2026 às 15:02", "286,59m2").
- Tipo do imóvel por dicionário de termos (apartamento, apto, casa, sobrado, terreno, lote, data de terras, vaga, box, sala, galpão, área rural, gleba).
- Cidade e UF a partir de padrões como "Curitiba/PR" e "Londrina - PR", validados contra a tabela de municípios do IBGE.
- Geolocalização: CEP quando houver; senão, endereço completo em um serviço de geocodificação, com cache por endereço.

**Onde a IA entra**

- **Extração de texto livre:** títulos como "UNIDADE N° 01 do CONJUNTO RESIDENCIAL GRACIANO, Curitiba/PR" viram tipo, cidade e área quando as regras falham. Saída em JSON validado; campo que o modelo não encontrar fica vazio, nunca estimado.
- **Sinais de risco no título e na descrição:** parte ideal, direitos do executado, área inedificável, exclusivo para condôminos, ocupado. Viram etiquetas no card.
- **Leitura de editais (fase 3):** ocupação, quem paga IPTU e condomínio, parcelamento, financiamento e FGTS. Dados pessoais do PDF são descartados na extração.
- **Reserva para layout quebrado:** se o parser de uma fonte falhar, a IA extrai os campos do HTML bruto e o sistema avisa para corrigir o adaptador.

Valores monetários e datas de praça nunca são preenchidos por IA quando a regra falha; o lote vai para revisão.

**Deduplicação**

1. Chave forte: número da matrícula + cartório, quando disponível.
2. Chave média: CEP + número + complemento normalizados.
3. Chave fraca: similaridade de endereço (trigramas) + mesma cidade + área com diferença menor que 5% + mesmo valor de avaliação.

Lotes que casam viram um único imóvel na busca, com todas as fontes listadas. O botão principal aponta para quem recebe o lance (o leiloeiro); a página da Caixa fica como link secundário. Casos de chave fraca com baixa confiança ficam separados até revisão.

## Interface

A interface é de busca e triagem: o usuário filtra, compara cards e sai para o leiloeiro pelo botão. Feita em React com Vite (SPA); a identidade visual está detalhada na seção seguinte.

**Telas**

| Tela | Conteúdo | Fase |
| --- | --- | --- |
| Busca | Filtros na lateral (gaveta no celular), lista de cards, alternar para mapa (fase 2), ordenação, contador de resultados | 1 |
| Resumo do imóvel | Dados essenciais, praças, links para edital e matrícula, fontes onde aparece, botão Ver no leiloeiro | 1 |
| Favoritos e buscas salvas | Lista pessoal e alertas por e-mail ou WhatsApp | 2 |
| Painel administrativo | Fontes, saúde das coletas, lotes em revisão, cliques por fonte | 1 |

**Card do imóvel**

- Tipo + área + quartos e vagas ("Apartamento · 66 m² · 2 qts · 1 vaga").
- Cidade e bairro.
- Preço vigente em destaque, com a praça correspondente ("2ª praça").
- Valor de avaliação e desconto calculado.
- Data e hora da próxima praça, com contagem regressiva quando faltar menos de 7 dias.
- Modalidade (judicial, extrajudicial, venda direta) e nome do leiloeiro.
- Etiquetas: aceita financiamento, FGTS, ocupado, parte ideal, direitos.
- Botão **Ver no leiloeiro**.

**Comportamento do botão**

- Abre a URL exata do lote, em nova aba, com `rel="noopener"`.
- O botão aponta para a rota /ir/\[id\] da própria ferramenta na Vercel, que registra o clique (lote, fonte, horário) no Supabase e redireciona para o leiloeiro. Esse número mostra o tráfego que a ferramenta gera para cada leiloeiro e sustenta conversas de parceria.
- Segurança do redirecionamento: a rota recebe só o id do lote e redireciona para a URL gravada no banco, nunca para uma URL vinda da requisição. Assim não há redirecionamento aberto. O worker só grava URLs `https` do domínio cadastrado da fonte.
- O clique é gravado por uma função `register_click(lot_id)` no banco, que só insere e tem limite de frequência. A Vercel não precisa de chave privilegiada para isso. A rota é uma Vercel Function (pasta `api/`), não é pré-carregada pelo front e ignora robôs conhecidos, para não inflar a contagem.
- Se o lote foi removido ou encerrado desde a última coleta, a tela avisa em vez de levar a uma página vazia.

**Aviso fixo em todas as páginas de imóvel:** "Informações reproduzidas do site do leiloeiro em \[data da coleta\]. Confira sempre o edital e a matrícula antes de dar lance."

**Requisitos transversais:** mobile-first, carregamento da busca abaixo de 1 s com filtros comuns, acessibilidade WCAG AA e páginas indexáveis por cidade e tipo se o produto for público. Uma SPA em Vite entrega HTML vazio aos buscadores. Enquanto a ferramenta for interna, isso não importa. Se ela abrir ao público, as páginas de cidade e tipo passam a ser pré-renderizadas no build, por exemplo com o modo framework do React Router, que roda sobre o próprio Vite, sem trocar de stack.

## Identidade visual e experiência

O Apex Leilões herda a linguagem do Grupo Apex: preto profundo, branco puro e dourado, com linhas finas e muito espaço vazio. A sensação buscada é a de um showroom de alto padrão ou de um private banking, não a de um site de classificados.

**Paleta.** As cores da marca foram medidas nas peças do grupo (logo do Grupo Apex e artes do Motorsport Park, Drift Experience e Car Detailing); as derivadas completam a interface.

| Token | Hex | Origem | Uso |
| --- | --- | --- | --- |
| Preto Apex | #050505 | Fundo do logo | Fundo base, header, hero, rodapé |
| Grafite | #161513 | Fundo das artes | Cards, painéis, barra de filtros |
| Grafite elevado | #1F1D1A | Derivada | Hover de card, modais, menus |
| Linha | #2C2925 | Derivada | Bordas e divisores |
| Branco Apex | #FFFFFF | Wordmark APEX | Títulos e logotipo |
| Marfim | #F5F3EE | Derivada | Texto corrido, menos cansativo que o branco puro |
| Cinza quente | #A8A39A | Derivada | Texto secundário, rótulos, metadados |
| Dourado Apex | #E1BC6D | Palavra GRUPO e linhas do logo | Destaque principal: preço, CTA, ícones ativos, linhas finas |
| Ouro profundo | #B58D4F | Chevron do A e subtítulos das artes | Bordas douradas, hover e pressed, gráficos |
| Ouro claro | #EDC87C | Brilho do dourado no logo | Ponta clara de gradientes e realces |
| Âmbar pôr do sol | #F6A543 | Céu das artes do Motorsport Park | Só em imagens de hero e contagem regressiva de praça próxima |
| Verde oportunidade | #5FBF8A | Funcional, fora da marca | Etiqueta de desconto alto |
| Vermelho alerta | #E5675A | Funcional, fora da marca | Etiquetas de risco: ocupado, parte ideal |

**Regras de cor**

- Proporção aproximada: 70% preto e grafite, 20% branco e marfim, no máximo 10% dourado. Dourado demais deixa de parecer luxo.
- Gradiente dourado para o botão principal e o preço em destaque: `linear-gradient(135deg, #B58D4F, #E1BC6D 55%, #EDC87C)`.
- Linha de assinatura, igual à do logo: 1 px dourado que se apaga nas pontas, `linear-gradient(90deg, transparent, #E1BC6D, transparent)`, usada para separar seções e emoldurar títulos.
- Contraste conferido (WCAG AA exige 4,5:1 para texto): dourado sobre preto 11,3:1, ouro profundo sobre grafite 6:1, cinza quente sobre grafite 7,3:1 (6,7:1 no hover #1F1D1A). Texto preto sobre o botão dourado varia de 11,3:1 no centro a 6,7:1 na ponta escura (#B58D4F) do gradiente: passa em todos os pontos. Vermelho alerta sobre grafite 5,6:1; verde oportunidade 8,1:1. Nenhum texto em cinza mais escuro que #A8A39A.
- Dark-first: o site nasce escuro. Um tema claro, se vier, é fase 4.

**Tipografia**

- Logotipo: sempre o arquivo vetorial oficial (SVG) do grupo, nunca recriado em fonte. Falta receber esse arquivo.
- Títulos e rótulos: sans geométrica em caixa alta com espaçamento largo, como "MOTORSPORT PARK" e "PISTA & EVENTOS" nas artes. Sugestão: Montserrat 500 a 600, espaçamento de 0,2 a 0,3 em nos rótulos, até haver guia de marca.
- Texto e interface: Inter 400 e 500.
- Preços: Montserrat 600 em dourado, com algarismos tabulares para alinhar valores na lista.
- Fontes servidas pelo próprio site via pacotes `@fontsource` (nenhuma requisição ao Google), com `font-display: swap`.

**Linguagem visual premium**

- Hero cinematográfico: skyline de Curitiba ao pôr do sol (imagem ou vídeo gerado com IA pela frente audiovisual), gradiente escuro por cima, título curto e a barra de busca central em grafite translúcido com desfoque.
- Diagonais douradas finas nos cantos do hero, como nas artes do grupo.
- Muito respiro: grid de 12 colunas, margens generosas, no máximo 3 cards por linha no desktop.
- Formas geométricas e precisas como o logo: cantos de 6 a 8 px, sem sombras pesadas; profundidade por camadas de grafite e bordas de 1 px.
- Fotos dos imóveis em 16:10 com vinheta sutil. Sem foto autorizada, um placeholder elegante: mapa escuro do local ou o ícone do tipo de imóvel em traço dourado, nunca imagem quebrada.
- Mapa em estilo escuro personalizado, marcadores e agrupamentos dourados.
- Ícones lineares finos (Lucide, traço 1,5 px) em marfim; dourados quando ativos.
- Movimento discreto: 150 a 250 ms; card sobe 2 px e acende a borda dourada no hover; números do hero contam até o valor; tudo desligado com `prefers-reduced-motion`.
- Carregamento com skeletons em grafite e brilho dourado sutil.
- Rodapé com a assinatura "GRUPO APEX" entre linhas douradas, como nas artes, reforçando o ecossistema.

**Componentes-chave**

- **Card do imóvel:** foto; etiqueta de modalidade em caixa alta; preço vigente grande em dourado; avaliação em cinza quente com o desconto em verde; praça e contagem regressiva; cidade e bairro; botão Ver no leiloeiro.
- **Botões:** principal com gradiente dourado e texto preto; secundário com contorno dourado de 1 px e texto dourado; terciário só texto em marfim.
- **Filtros:** chips grafite; o ativo ganha borda e texto dourados. No celular, gaveta de baixo para cima.
- **Página do imóvel:** foto ou mapa em largura total; coluna fixa à direita com preço, praças, contagem regressiva e CTA; abaixo, dados, etiquetas de risco e links para edital e matrícula.

**Implementação.** Tokens em variáveis CSS ligadas ao Tailwind; componentes acessíveis do shadcn/ui (Radix) redesenhados com a paleta; transições CSS no protótipo e Framer Motion quando houver animações de estado mais ricas; MapLibre para o mapa; imagens em AVIF/WebP com `srcset` e `loading="lazy"`. Meta de desempenho: LCP abaixo de 2,5 s no celular.

## Jurídico, LGPD e direitos sobre conteúdo

Uso interno tem risco baixo; abrir ao público ou cobrar pelo acesso exige parecer jurídico antes do lançamento. Este plano não substitui essa análise.

**Coleta e termos de uso**

- Dados de leilão são publicados para dar publicidade à venda, mas cada site tem seus termos. Fonte que proíbe coleta ou bloqueia robôs fica desativada até haver autorização.
- Canal de remoção: qualquer leiloeiro pode pedir para sair, e o pedido é atendido em até 48 h.
- Caminho preferencial no médio prazo: parceria. O leiloeiro ganha tráfego gratuito e pode enviar um feed estruturado, o que também reduz o esforço de coleta.

**Direito autoral**

- Textos e fotos dos anúncios têm autor. O card mostra só fatos (tipo, área, valores, datas, local), escritos pela ferramenta, e não copia a descrição completa.
- Fotos: no MVP, sem foto ou com miniatura apenas de fontes que autorizem. A decisão final sobre fotos depende do parecer.
- Editais e matrículas são apenas linkados, nunca copiados.

**LGPD**

- Editais e matrículas contêm nomes e documentos de devedores e executados. A ferramenta guarda somente dados do imóvel e remove nomes, CPF e CNPJ das descrições antes de gravar.
- Exceção controlada: os snapshots brutos (HTML e CSV) são cópias fiéis da fonte e podem conter esses dados. Eles ficam em bucket privado, com acesso restrito ao worker e aos administradores, retenção máxima de 30 dias e uso limitado a reprocessamento e auditoria. A base legal (legítimo interesse) e essa retenção entram no registro de tratamento e no parecer jurídico.
- O risco é real: o Leilão Imóvel já recebeu [reclamação por exposição de dados pessoais](https://www.reclameaqui.com.br/leilao-imovel/vazamento-de-dados-pessoais-nome-documentos-e-endereco-expostos-sem-autorizacao_Hv__3wps7czBxCSM/) em um anúncio, e respondeu que os dados estavam na matrícula linkada.
- Dados dos usuários (conta, buscas salvas, telefone para WhatsApp): consentimento explícito para alertas, política de privacidade, exclusão de conta pelo próprio usuário e encarregado (DPO) indicado.

Os dados ficam no Brasil: worker de coleta em São Paulo; banco, Auth e Storage do Supabase na [região São Paulo (sa-east-1)](https://supabase.com/docs/guides/platform/regions), e as Functions da interface configuradas na região gru1 da Vercel, também em São Paulo (o padrão da Vercel é Washington, D.C., então a região precisa ser definida no projeto).

**Termos das plataformas**

- A [política de uso aceitável da Vercel](https://vercel.com/legal/acceptable-use-policy) proíbe usar os serviços para scraping. Por isso nenhuma coleta roda na Vercel; ela só hospeda a interface.
- A [política de uso aceitável do Supabase](https://supabase.com/docs/company/aup) proíbe armazenar ou processar dados raspados em violação dos termos de uso ou do robots.txt da fonte. A regra de só ativar uma fonte depois de checar termos e robots.txt deixa de ser boa prática e vira condição contratual: fonte não liberada não entra no banco.
- GitHub Actions não serve como coletor alternativo: os termos do GitHub vetam o uso de Actions para atividades não ligadas ao software do próprio repositório.
- O provedor do servidor do worker também tem política de uso. Ela é lida na fase 0, antes de contratar, e a coleta segue as mesmas regras de termos e robots.txt das fontes.
- Se uma fonte relevante exigir algo fora dessas regras, o caminho é autorização ou feed do leiloeiro, não outra infraestrutura.

**Responsabilidade sobre a informação.** Todo imóvel mostra a data da coleta e o aviso de conferir edital e matrícula. A ferramenta não recomenda compra nem garante exatidão.

## Operação e qualidade

O risco operacional número um de um agregador é um site mudar o layout e o adaptador passar a trazer dados errados sem ninguém perceber. O monitoramento existe para pegar isso no mesmo dia.

**Alertas automáticos por fonte** (Telegram ou e-mail para o responsável)

| Verificação | Dispara quando |
| --- | --- |
| Volume | Lotes lidos caem mais de 30% contra a média dos últimos 7 dias |
| Falhas de parse | Mais de 5% dos lotes da coleta falham na validação |
| Frescor | Fonte sem coleta bem-sucedida há mais de 36 h |
| Campos críticos | Preço, cidade ou URL vazios em mais de 2% dos lotes |
| Bloqueio | Respostas 403 ou 429 repetidas; a fonte é pausada automaticamente |

**Fila e logs.** Jobs com 5 tentativas falhas ou fila parada há mais de 1 h também geram alerta. Logs do worker ficam no provedor do servidor; banco, cron e filas, no painel do Supabase; a interface, no painel da Vercel. Heartbeat do worker ausente por mais de 10 min gera alerta.

**Testes**

- Cada adaptador tem páginas reais salvas como fixtures e testes que comparam a saída esperada. Mudou o layout: atualiza a fixture, ajusta o parser, os testes passam.
- Validação de esquema (pydantic no worker e constraints no Postgres) em toda gravação: preço maior que zero, datas coerentes, UF válida, URL `https` no domínio da fonte. Testar se a URL abre exigiria uma requisição a mais por lote, então isso fica para a amostragem.
- Testes de banco: as políticas RLS e a view `public_lots` são testadas por papel (`anon`, `authenticated`, admin, `worker`), confirmando que cada um só enxerga e grava o que deve.
- Amostragem semanal: 20 lotes aleatórios conferidos contra o site de origem.

**Painel de saúde** no admin: última coleta por fonte, novos, alterados e removidos por dia, taxa de erro e lotes em revisão.

## Roadmap

O MVP fica pronto em 5 a 8 semanas (fases 0 e 1); as fases seguintes ampliam a cobertura e acrescentam inteligência, cada uma liberada por um critério objetivo.

&#91;embedded content: roadmap · 5 fases, 4 portões\]

Prazos estimados para 1 desenvolvedor em dedicação parcial a integral; o volume de referência é o número público de imóveis ativos no PR definido na seção de fontes.

## Stack, infraestrutura e custos

Front em React (Vite) na Vercel, backend em Python num worker próprio e Supabase no meio; as três peças ficam em São Paulo.

| Camada | Tecnologia | Observação |
| --- | --- | --- |
| Front | React 19 + Vite + TypeScript, React Router, Tailwind CSS 4, componentes acessíveis próprios (shadcn/ui quando fizer sentido), MapLibre | SPA servida como arquivos estáticos; rotas de busca, imóvel e admin; nenhuma coleta |
| Hospedagem do front | Vercel Pro, região gru1 | Preview por pull request |
| Backend de coleta | Python 3.12: httpx, selectolax, pandas, pydantic, Playwright, psycopg | Serviço contínuo em container, assíncrono |
| Hospedagem do backend | Servidor em São Paulo (ex.: AWS sa-east-1), com Docker e reinício automático | Provedor escolhido na fase 0 |
| Agendamento e fila | pg\_cron + Supabase Queues (pgmq) | Enfileira coletas; timeout de visibilidade e nova tentativa |
| Banco | Supabase Postgres + PostGIS + pg\_trgm | Mapa, raio, busca aproximada, deduplicação |
| Arquivos | Supabase Storage, bucket privado | Snapshots de 30 dias e arquivos da Caixa |
| Usuários | Supabase Auth + RLS | Login, ativação por código de acesso (tabela de códigos + Edge Function com limite de tentativas), favoritos, buscas salvas e acesso ao admin. As views de lotes só respondem a usuários com plano ativo |
| Segredos | Variáveis de ambiente do servidor e da Vercel | Credencial do papel `worker` só no servidor do worker; a Vercel usa a chave pública e a sessão do usuário; a `service_role` fica fora das duas aplicações |
| IA | API de LLM chamada pelo worker | Só lotes novos ou alterados |
| Alertas | Worker + e-mail transacional; WhatsApp Business na fase 2 | Disparados ao fim de cada coleta |
| Análises e score | Python no mesmo repositório do worker | Preço por m², score e estudos lendo o banco |

Uma API própria em FastAPI não é necessária no MVP: o front lê o Supabase direto, protegido por RLS. Se surgir lógica de negócio pesada, ela pode ir para a Vercel, desde que não faça coleta.

**Planos obrigatórios**

- **Vercel Pro.** O Hobby é [restrito a uso pessoal não comercial](https://vercel.com/docs/limits/fair-use-guidelines), e uma ferramenta de empresa conta como uso comercial. O Pro custa [US$ 20/mês com US$ 20 de crédito de uso incluído](https://vercel.com/pricing).
- **Supabase Pro.** O plano gratuito [pausa o projeto após 1 semana de inatividade e tem 500 MB de banco](https://supabase.com/docs/pricing). O Pro custa US$ 25/mês, com 8 GB de disco, backups diários por 7 dias e US$ 10 de créditos de computação, que cobrem a instância Micro.
- **Servidor do worker.** Valor a cotar na fase 0; uma instância pequena atende o MVP, e o Playwright pede mais memória quando entrar.

**Custo fixo de partida:** cerca de US$ 45/mês (Vercel Pro com 1 desenvolvedor + Supabase Pro com instância Micro) mais o servidor do worker, sem impostos. Custos variáveis: uso além das franquias, chamadas de LLM, geocodificação e e-mail. Preços conferidos em novembro de 2026.

**Ambientes e repositório.** Um repositório só: o front Vite fica na raiz (`src/`, `public/`), e quando o backend começar entram ao lado `services/worker` (Python, Docker), `supabase/` (migrações e seeds) e `api/` (Vercel Functions, como a rota /ir). Deploy do front pela integração Git da Vercel, do worker por imagem Docker via CI, e do banco pela Supabase CLI. Um projeto Supabase separado para desenvolvimento (o gratuito serve, aceitando a pausa).

## Riscos e mitigações

Os riscos que mais pesam são coletar fora das regras das plataformas, quebra silenciosa de adaptadores e questionamento jurídico de leiloeiros; todos têm mitigação desde a fase 1.

| Risco | Impacto | Mitigação |
| --- | --- | --- |
| Coleta fora das regras das plataformas | Suspensão da conta Supabase ou Vercel | Coleta só no worker e só de fontes com termos e robots.txt compatíveis; Vercel apenas exibe |
| Site muda o layout | Dados errados ou lotes sumindo | Alertas de volume e parse, fixtures, IA como reserva |
| Leiloeiro questiona a coleta | Remoção de fonte, notificação | Resumo + link, canal de remoção, parecer antes de abrir ao público, parcerias |
| Fonte bloqueia acesso | Perda de cobertura | Pausa automática, contato para autorização ou feed; alguns sites barram IPs de datacenter |
| Worker fora do ar | Dados desatualizados | Reinício automático, heartbeat com alerta, jobs persistidos na fila |
| Fonte que exige JavaScript para listar | Fora da cobertura | Playwright na fase 2, quando os termos permitirem; senão, feed do leiloeiro |
| Caixa muda o arquivo | Fonte principal parada | Validação de colunas, alerta imediato, snapshot bruto para reprocessar |
| Lote vendido ou suspenso ainda aparece | Perda de confiança | Atualização a cada 6 h perto da praça, data da coleta visível |
| Duplicatas | Busca poluída | Deduplicação em 3 níveis com revisão dos casos fracos |
| Exposição de dados pessoais | LGPD | Limpeza de nomes e documentos antes de gravar; editais só por link |
| Custo de IA | Despesa crescente | IA só em lotes novos ou alterados, cache, modelo pequeno |
| Planos e limites das plataformas mudam | Custo ou arquitetura | Revisão trimestral dos limites citados neste plano |
| Concorrência com agregadores maduros | Baixa adoção se for público | Foco regional (PR) e diferenciais: sinais de risco, alertas, integração com o ecossistema Apex |

## Próximos passos

**Etapa atual: protótipo visual estático (antes da fase 0).** Front em Vite + React + TypeScript rodando só em `localhost`, com dados fictícios em arquivo local, sem banco, sem coleta e sem contas em serviços externos. O objetivo é validar a identidade visual e o fluxo das telas (página informativa, entrar, cadastro, ativação por código, recuperação de senha, início do aluno, busca com filtros, página do imóvel, saída para o leiloeiro e painel de fontes) antes de investir no backend. Login, cadastro, confirmação de e-mail, ativação por código e recuperação de senha já usam o Supabase Auth (projeto criado em novembro de 2026), com as tabelas `profiles`, `access_codes` e `access_code_attempts` em `supabase/migrations/`. Os imóveis também estão no banco (`lots`, `lot_rounds`, `lot_documents`, `lot_links`, `lot_history`, `sources`, `crawl_runs`, `clicks`), lidos por funções paginadas (`search_lots`, `get_lot`) e escritos por `upsert_lot`, que é a porta de entrada do futuro sistema de coleta. Por enquanto, os lotes do banco são os fictícios do seed de demonstração. Sem `.env`, o site usa autenticação e dados simulados, para testes. A camada de dados fica isolada num único módulo, para depois trocar o arquivo local pelo Supabase sem reescrever as telas. A interface avisa que os dados são fictícios.

A fase 0 começa com o arquivo da Caixa-PR e com cinco pendências que dependem da Apex.

**Decisões da Apex**

- [x] Público da ferramenta: alunos dos planos Leilões Professional e Leilões Mastermind, com conta e código de acesso.
- [ ] Validade do acesso à ferramenta (vitalício, 12 meses ou enquanto durar a turma) e o que acontece ao fim do prazo.
- [ ] Confirmar a idade mínima de 18 anos no cadastro.
- [ ] Texto final dos Termos de Uso e da Política de Privacidade (o protótipo tem minutas), encarregado de dados (DPO) e prazo de retenção.
- [ ] Plataforma de venda do curso (Kiwify, Hotmart ou ambas), que define o webhook de geração do código.
- [ ] Região inicial: só PR ou PR + SC + SP.
- [ ] Lista dos leiloeiros que você já acompanha, para priorizar adaptadores.
- [ ] Domínio do Apex Leilões e registro da marca no INPI.
- [ ] Enviar o logotipo oficial em vetor (SVG) e, se houver, o guia de marca do grupo.

**Fase 0 (técnica)**

- [ ] Baixar e mapear o arquivo da Caixa-PR: colunas, codificação, volume, frequência de atualização.
- [ ] Ler termos de uso e robots.txt de Caixa, Nakakogue e Mega Leilões e registrar no catálogo. Se algum deles não liberar a coleta, trocar por outro leiloeiro do PR que libere, ou buscar acordo, antes de fechar o critério do MVP.
- [ ] Testar o download da Caixa e as páginas de detalhe a partir de um IP de datacenter em São Paulo, antes de contratar o servidor. Há sites que bloqueiam faixas de nuvem.
- [ ] Identificar as plataformas white-label mais usadas pelos leiloeiros do PR.
- [ ] Criar o projeto Supabase Pro e o time Vercel Pro, escolher o servidor do worker em São Paulo e ativar PostGIS, pg\_trgm, pgmq e pg\_cron.
- [ ] Criar o monorepo, as migrações do banco, os tokens visuais e o primeiro coletor Python (Caixa).
- [x] Nova senha pelo e-mail funcionando em qualquer navegador (link com token, link expirado explicado) e proteção do acesso: CAPTCHA Cloudflare Turnstile no cadastro, login e nova senha (pronto, liga por variável), campo isca e tempo mínimo nos formulários, cabeçalhos de segurança (CSP, sem iframe, HSTS, noindex) e varredura de permissões do banco nos testes. Falta o dono ligar o CAPTCHA e os limites no painel do Supabase (README).

## Fontes consultadas

- [Caixa — Lista completa de imóveis (download por UF)](https://venda-imoveis.caixa.gov.br/sistema/download-lista.asp)
- [Apify — Caixa Leilões Scraper Completo](https://apify.com/leadercorp/caixa-leiloes-scraper.md)
- [Apify — Caixa Leilão de Imóveis Scraper](https://apify.com/jungle_synthesizer/caixa-leilao-de-imoveis-scraper)
- [Registro de Imóveis do Brasil — Bancos mantêm cerca de R$ 10 bi em imóveis retomados](https://www.registrodeimoveis.org.br/bancos-mantem-cerca-de-r-10-bi-em-imoveis-retomados)
- [Nakakogue Leilões — Lotes](https://www.nakakogueleiloes.com.br/lotes/consulta/1/)
- [Mega Leilões — Apartamentos no PR](https://www.megaleiloes.com.br/imoveis/apartamentos/pr)
- [Spy Leilões — Imóveis no PR](https://spyleiloes.com.br/imoveis-leilao/pr)
- [Jornal do Brás — perfil da Spy Leilões](https://jornaldobras.com.br/noticia/115999/de-uma-dificuldade-pratica-ao-google-dos-leiloes-que-facilita-a-busca-por-imoveis)
- [Leilão Imóvel — Quem somos](https://www.leilaoimovel.com.br/quem-somos)
- [Leilão Imóvel — cobertura de leiloeiros e bancos](https://www.leilaoimovel.com.br/leilao-de-imoveis-tipo/agencia)
- [Reclame Aqui — resposta do Leilão Imóvel sobre dados pessoais](https://www.reclameaqui.com.br/leilao-imovel/vazamento-de-dados-pessoais-nome-documentos-e-endereco-expostos-sem-autorizacao_Hv__3wps7czBxCSM/)
- [PGFN — Comprei](https://comprei.pgfn.gov.br/)
- [Vercel — Acceptable Use Policy](https://vercel.com/legal/acceptable-use-policy)
- [Vercel — Fair Use Guidelines](https://vercel.com/docs/limits/fair-use-guidelines)
- [Vercel — Pricing](https://vercel.com/pricing)
- [Vercel — Functions Limits](https://vercel.com/docs/functions/limitations)
- [Vercel — Regions](https://vercel.com/docs/regions)
- [Supabase — Acceptable Use Policy](https://supabase.com/docs/company/aup)
- [Supabase — Pricing](https://supabase.com/docs/pricing)
- [Supabase — Queues (pgmq)](https://supabase.com/docs/guides/queues/pgmq)
- [Supabase — Available regions](https://supabase.com/docs/guides/platform/regions)
