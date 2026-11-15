# Apex Leilões

Agregador de imóveis em leilão do Grupo Apex. Reúne numa busca só os lotes da Caixa e dos leiloeiros do Paraná, mostra o preço da praça vigente com o desconto calculado do mesmo jeito para todos e leva o usuário à página do lote no site do leiloeiro, onde o lance acontece.

O plano completo do produto está em [Apex Leilões — Plano da Ferramenta de Agregação de Imóveis.md](./Apex%20Leilões%20—%20Plano%20da%20Ferramenta%20de%20Agregação%20de%20Imóveis.md).

## Etapa atual: protótipo visual estático

- Roda só em `localhost`. Não tem banco, login, coleta nem contas em serviços externos.
- **Todos os imóveis, números e status das fontes são fictícios.** Ruas e bairros são reais (sem número), mas valores, datas e lotes são inventados. A interface avisa isso no cabeçalho, no rodapé e na página de cada imóvel.
- As datas das praças são relativas ao dia em que o protótipo é aberto, então contagens regressivas e "praças da semana" continuam fazendo sentido com o passar do tempo.

## Como rodar

Requisito: Node.js 22 ou superior.

```bash
npm install
npm run dev        # http://localhost:5173
```

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Verificação de tipos + build de produção em `dist/` |
| `npm run preview` | Serve o build de produção localmente |
| `npm test` | Testes unitários (Vitest) |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript sem gerar arquivos |

## Telas

| Rota | Tela |
| --- | --- |
| `/` | Início: busca rápida, praças da semana, como funciona, imóveis por cidade |
| `/busca` | Busca com filtros (cidade, tipo, preço, desconto, data da praça, modalidade, pagamento, fonte) e ordenação. Os filtros ficam na URL, então uma busca pode ser compartilhada |
| `/imovel/:id` | Resumo do imóvel: dados, pontos de atenção, documentos, fontes, histórico, praças e botão "Ver no leiloeiro" |
| `/ir/:id` | Saída para o leiloeiro. Na versão final, registra o clique e redireciona; no protótipo, mostra o que aconteceria |
| `/fontes` | Painel interno de saúde das fontes e da coleta |

## Stack

React 19, Vite 8, TypeScript (strict), React Router 7, Tailwind CSS 4, Lucide e fontes servidas localmente via `@fontsource` (Montserrat e Inter, conforme o plano). Testes com Vitest.

## Estrutura

```
src/
├── data/            # tipos de domínio, dados fictícios e repository.ts
├── lib/             # regras de negócio puras: preço vigente, desconto, filtros, formatação
├── components/
│   ├── layout/      # cabeçalho, rodapé, layout das páginas
│   ├── lot/         # card, imagem substituta, praças, etiquetas
│   ├── search/      # busca do topo e painel de filtros
│   └── ui/          # marca provisória, etiquetas, skeleton
├── pages/           # uma tela por arquivo (carregadas sob demanda, exceto a inicial)
└── styles/index.css # tokens da identidade visual e componentes base
```

## Decisões

- **Camada de dados isolada.** As telas leem dados só por [src/data/repository.ts](src/data/repository.ts). Na fase 1 esse arquivo passa a consultar a view `public_lots` do Supabase, mantendo as mesmas funções, e as telas não mudam.
- **Regras de negócio puras e testadas.** O preço vigente (lance atual, senão o mínimo da praça vigente, senão o valor da venda direta) e o desconto (`1 − preço / avaliação`, vazio quando não há avaliação) ficam em [src/lib/pricing.ts](src/lib/pricing.ts), com testes.
- **Filtros vindos da URL são tratados como entrada não confiável.** Só valores de listas conhecidas são aceitos; o resto é descartado ([src/lib/filters.ts](src/lib/filters.ts)).
- **Sem fotos de terceiros nos imóveis**, como pede o plano. No lugar entra um mapa escuro abstrato, gerado a partir do id do lote, com o ícone do tipo de imóvel. Ele não representa a localização real.
- **Marca provisória.** O logotipo oficial em SVG ainda não foi recebido; [src/components/ui/BrandMark.tsx](src/components/ui/BrandMark.tsx) é o único ponto a trocar.

## Créditos

Foto de Curitiba no topo da página inicial: [Wilfredor, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Curitiba_Skyline_2.jpg), domínio público (CC0).
