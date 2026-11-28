# Apex Leilões

Agregador de imóveis em leilão do Grupo Apex. Reúne numa busca só os lotes da Caixa e dos leiloeiros do Paraná, mostra o preço da praça vigente com o desconto calculado do mesmo jeito para todos e leva o usuário à página do lote no site do leiloeiro, onde o lance acontece.

O plano completo do produto está em [Apex Leilões — Plano da Ferramenta de Agregação de Imóveis.md](./Apex%20Leilões%20—%20Plano%20da%20Ferramenta%20de%20Agregação%20de%20Imóveis.md).

## Etapa atual: protótipo visual estático

- Roda só em `localhost`. Não tem banco, coleta nem contas em serviços externos.
- **Login, cadastro e ativação são simulados no navegador.** Qualquer e-mail válido e qualquer senha entram; no cadastro, qualquer código com 8 letras e números ou mais ativa a conta (códigos que começam com `MM` simulam o plano Mastermind). Nenhuma senha é guardada, e os dados da conta ficam só no `localStorage` deste navegador.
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

## Quem acessa o quê

A ferramenta é exclusiva dos alunos dos planos **Leilões Professional** e **Leilões Mastermind** da Apex Academy.

| Situação | O que vê |
| --- | --- |
| Visitante | Página informativa: a ferramenta, imóveis de exemplo (bloqueados), o curso, os planos e como liberar o acesso |
| Conta criada, sem código | Página informativa e a tela de ativação; as áreas de aluno levam para `/ativar` |
| Conta ativada | Tudo: início do aluno, busca, imóvel, editais, saída para o leiloeiro e fontes |

Quem entra continua conectado entre visitas, até clicar em **Sair da conta** e confirmar. Sair em uma aba vale para as outras.

## Telas

| Rota | Tela | Acesso |
| --- | --- | --- |
| `/` | Página informativa (visitante) ou início do aluno (busca rápida, praças da semana, como funciona, cidades) | Todos |
| `/entrar` | Login com e-mail e senha, e link "Esqueci minha senha" | Visitante |
| `/cadastro` | Etapa 1: nome, sobrenome, e-mail, data de nascimento, senha forte com barra de força, confirmação e aceite dos termos | Visitante |
| `/ativar` | Etapa 2: código único recebido na compra do curso | Conta sem código |
| `/recuperar-senha` | Pede o e-mail e confirma o envio do link, sem revelar se a conta existe | Visitante |
| `/redefinir-senha` | Tela aberta pelo link do e-mail: nova senha forte | Todos |
| `/termos`, `/privacidade` | Minutas dos Termos de Uso e da Política de Privacidade (LGPD), para revisão jurídica | Todos |
| `/busca` | Busca com filtros (cidade, tipo, preço, desconto, data da praça, modalidade, pagamento, fonte) e ordenação. Os filtros ficam na URL, então uma busca pode ser compartilhada | Aluno ativo |
| `/imovel/:id` | Resumo do imóvel: dados, pontos de atenção, documentos, fontes, histórico, praças e botão "Ver no leiloeiro" | Aluno ativo |
| `/ir/:id` | Saída para o leiloeiro. Na versão final, registra o clique e redireciona; no protótipo, mostra o que aconteceria | Aluno ativo |
| `/fontes` | Painel interno de saúde das fontes e da coleta | Aluno ativo |

## Stack

React 19, Vite 8, TypeScript (strict), React Router 7, Tailwind CSS 4, Lucide e fontes servidas localmente via `@fontsource` (Montserrat e Inter, conforme o plano). Testes com Vitest.

## Estrutura

```
src/
├── auth/            # sessão, guards de rota e mockAuth.ts (o único arquivo a trocar pelo Supabase Auth)
├── data/            # tipos de domínio, dados fictícios, conteúdo do curso e repository.ts
├── lib/             # regras puras: preço vigente, desconto, filtros, formatação e validação de formulários
├── components/
│   ├── auth/        # campos, barra de força da senha, etapas do cadastro, confirmação de saída
│   ├── layout/      # cabeçalho, rodapé, menu da conta, layout do site e das telas de conta
│   ├── lot/         # card, imagem substituta, praças, etiquetas
│   ├── search/      # busca do topo e painel de filtros
│   └── ui/          # marca provisória, etiquetas, skeleton
├── pages/           # uma tela por arquivo; auth/ tem entrar, cadastro, ativação e senha
└── styles/index.css # tokens da identidade visual e componentes base
```

## Decisões

- **Camada de dados isolada.** As telas leem dados só por [src/data/repository.ts](src/data/repository.ts). Na fase 1 esse arquivo passa a consultar a view `public_lots` do Supabase, mantendo as mesmas funções, e as telas não mudam.
- **Regras de negócio puras e testadas.** O preço vigente (lance atual, senão o mínimo da praça vigente, senão o valor da venda direta) e o desconto (`1 − preço / avaliação`, vazio quando não há avaliação) ficam em [src/lib/pricing.ts](src/lib/pricing.ts), com testes.
- **Filtros vindos da URL são tratados como entrada não confiável.** Só valores de listas conhecidas são aceitos; o resto é descartado ([src/lib/filters.ts](src/lib/filters.ts)).
- **Sem fotos de terceiros nos imóveis**, como pede o plano. No lugar entra um mapa escuro abstrato, gerado a partir do id do lote, com o ícone do tipo de imóvel. Ele não representa a localização real.
- **Autenticação isolada.** As telas usam só `useAuth()`. Na fase com Supabase, [src/auth/mockAuth.ts](src/auth/mockAuth.ts) passa a chamar o Supabase Auth, e a validação do código vira uma função no servidor com limite de tentativas. A trava das rotas no front é só experiência de uso: a proteção real dos dados fica no banco (RLS e views só para planos ativos).
- **Validação dos formulários testada.** E-mail, senha forte (8+ caracteres, maiúscula, minúscula, número e símbolo; máximo de 72, o limite do bcrypt), nome, idade mínima de 18 anos, código e redirecionamento seguro depois do login (só caminhos internos) ficam em [src/lib/validation.ts](src/lib/validation.ts), com testes.
- **Aceite registrado.** O cadastro guarda a versão e a data do aceite dos Termos e da Política. O consentimento para receber novidades é separado, opcional e começa desmarcado.
- **Marca provisória.** O logotipo oficial em SVG ainda não foi recebido; [src/components/ui/BrandMark.tsx](src/components/ui/BrandMark.tsx) é o único ponto a trocar.

## Créditos

Foto de Curitiba no topo da página inicial: [Wilfredor, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Curitiba_Skyline_2.jpg), domínio público (CC0).
