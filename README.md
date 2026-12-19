# Apex Leilões

Agregador de imóveis em leilão do Grupo Apex. Reúne numa busca só os lotes da Caixa e dos leiloeiros do Paraná, mostra o preço da praça vigente com o desconto calculado do mesmo jeito para todos e leva o usuário à página do lote no site do leiloeiro, onde o lance acontece.

O plano completo do produto está em [Apex Leilões — Plano da Ferramenta de Agregação de Imóveis.md](./Apex%20Leilões%20—%20Plano%20da%20Ferramenta%20de%20Agregação%20de%20Imóveis.md).

## Etapa atual: protótipo visual estático

- Roda só em `localhost`. Não tem banco, coleta nem contas em serviços externos.
- **Contas e imóveis no Supabase.** Com o `.env` configurado, login, cadastro, ativação por código e os imóveis vêm do banco (veja [Supabase](#supabase)). Os imóveis do banco, por enquanto, são os mesmos fictícios da demonstração, carregados pelo seed.
- **Modo simulado.** Sem `.env`, ou com `VITE_AUTH_MODE=mock`, a conta é simulada no navegador: qualquer e-mail e senha entram e qualquer código com 8+ letras e números ativa (`MM…` simula o Mastermind). Em "Esqueci minha senha", nenhum e-mail sai: a tela mostra o link que o e-mail teria (uso único, 1 hora). Não há CAPTCHA. Serve para testes automáticos e demonstrações offline.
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
| `npm run test:db` | Roda as migrações e o seed num Postgres local (PGlite) e testa segurança, regras de preço, busca paginada e desempenho |
| `npm run db:seed` | Gera de novo `supabase/seed/demo_lots.sql` a partir dos dados fictícios de `src/data/` |
| `npm run build:pages` | Build para o GitHub Pages: base `/apex-grupo-leiloes/`, mais `404.html` e `.nojekyll` em `dist/` |
| `npm run preview:pages` | Serve o build do Pages em `http://localhost:4173/apex-grupo-leiloes/` |

## Publicar no GitHub Pages

Endereço: **https://alexcohendambros.github.io/apex-grupo-leiloes/**. O workflow `.github/workflows/pages.yml` publica a cada push na `main` (ou à mão, em Actions → "Deploy GitHub Pages" → Run workflow). Antes, ele roda lint, testes e `test:db`; se algum falhar, nada é publicado.

**Uma vez só, antes do primeiro deploy:**

| Onde | O quê |
| --- | --- |
| GitHub → Settings → Pages | Source: **GitHub Actions** |
| GitHub → Settings → Secrets and variables → Actions | Secrets `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` (os mesmos do `.env`). Sem eles o workflow falha de propósito, para não publicar a demonstração no lugar do site real |
| Supabase → Authentication → URL Configuration (`https://supabase.com/dashboard/project/<ref>/auth/url-configuration`) | Site URL `https://alexcohendambros.github.io/apex-grupo-leiloes/`. Em Redirect URLs, os dois endereços exatos para onde o site manda os e-mails: `…/apex-grupo-leiloes/ativar` e `…/apex-grupo-leiloes/redefinir-senha`; para o desenvolvimento, `http://localhost:5173/**`. Sem isso, os links de confirmação e de nova senha voltam para o endereço errado (veja [Nova senha](#nova-senha-pelo-e-mail)) |
| GitHub → Settings → Secrets and variables → Actions → aba **Variables** (opcional) | `VITE_TURNSTILE_SITE_KEY`: a site key pública do CAPTCHA (veja [Proteção contra robôs](#proteção-contra-robôs-e-acessos-indevidos)). Vazia = sem CAPTCHA |

**Como funciona:**
- O site fica sob `/apex-grupo-leiloes/`. O roteador recebe esse basename; arquivos de `public/` e os links de e-mail usam `src/lib/basePath.ts`. Na raiz (`npm run dev`, `npm run build`) nada muda.
- O Pages não tem reescrita de rotas. O `404.html` é uma cópia do `index.html`: abrir `/apex-grupo-leiloes/imovel/…` direto, recarregar a página ou chegar pelo e-mail carrega o app, que mostra a tela certa (o status HTTP é 404, sem efeito para o aluno; o site é `noindex`).
- O site publicado é público, mas os dados não: o navegador só chama funções do banco que conferem o aluno ativo (RLS). A chave publishable é pública por definição.
- O Pages não deixa mandar cabeçalhos HTTP. A Content-Security-Policy vai numa `<meta>` gerada no build, o bloqueio de iframe fica no próprio app (`src/main.tsx`) e o `robots.txt` não vale (ele precisaria estar na raiz do domínio); o `noindex` do `index.html` continua valendo. Os cabeçalhos completos estão no `vercel.json`, para quando o site for para a Vercel.

## Supabase

**1. Chaves.** Copie `.env.example` para `.env` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` (Supabase → Project Settings → API Keys). A chave publishable é pública. A chave secreta (`sb_secret_…`) e a `service_role` nunca vão para o front: o app se recusa a iniciar se uma delas estiver no `.env`.

**2. Banco.** No SQL Editor do Supabase, rode [supabase/migrations/20261129000000_profiles_access_codes.sql](supabase/migrations/20261129000000_profiles_access_codes.sql) uma vez. Ele cria:

| Objeto | Para quê |
| --- | --- |
| `profiles` | Nome, sobrenome, nascimento, status (`pending`, `active`, `suspended`), plano e aceite dos termos. Criado por gatilho no cadastro, que valida idade (18+) e aceite no servidor. O aluno só lê o próprio perfil e só altera nome e preferência de e-mail. |
| `access_codes` | Códigos de uso único. Guarda só o hash SHA-256 e os 4 últimos caracteres. Depois de usado, o código fica `redeemed` para sempre, mesmo se a conta for apagada. O navegador não lê esta tabela. |
| `access_code_attempts` | Limite de 5 tentativas erradas a cada 15 minutos por usuário. |
| `redeem_access_code(código)` | Única função liberada para o site. Trava o código durante a ativação: se duas contas tentarem o mesmo código ao mesmo tempo, só uma consegue. |
| `generate_access_codes(plano, qtd, e-mail?, transação?)` | Gera códigos. Só pelo SQL Editor ou servidor. |
| `revoke_access_by_transaction(transação)` | Reembolso ou estorno: revoga o código e suspende a conta. |

Para gerar códigos de teste, rode no SQL Editor: `select * from public.generate_access_codes('professional', 3);`. O código aparece só nessa resposta. Com e-mail (`generate_access_codes('mastermind', 1, 'aluno@exemplo.com')`), ele só ativa a conta criada com aquele e-mail.

**3. Imóveis.** Depois do passo 2, rode [supabase/migrations/20261211000000_lots.sql](supabase/migrations/20261211000000_lots.sql) e, para ter os imóveis de demonstração, [supabase/seed/demo_lots.sql](supabase/seed/demo_lots.sql) (pode rodar de novo; para apagar: `delete from public.lots where content_hash = 'demo';`).

| Objeto | Para quê |
| --- | --- |
| `sources`, `crawl_runs` | Catálogo de fontes e histórico das coletas |
| `lots` | Anúncio normalizado. Preço vigente, desconto, próxima praça e preço por m² ficam gravados e indexados, calculados por gatilho com a mesma regra de [src/lib/pricing.ts](src/lib/pricing.ts) |
| `lot_rounds`, `lot_documents`, `lot_links`, `lot_history` | Praças, edital e matrícula, outras fontes do mesmo imóvel e histórico de preço e status |
| `clicks` | Cliques em "Ver no leiloeiro", sem IP |
| `search_lots(...)` | Busca paginada para alunos ativos: filtra, ordena e devolve só uma página (12 por padrão, até 48) com o total |
| `get_lot(slug)` | Página do imóvel, com documentos, histórico e outras fontes |
| `get_lot_stats()`, `get_showcase_lots(n)` | Únicas liberadas para visitantes: números agregados e 3 exemplos sem link do lote |
| `upsert_lot(json)` | Escrita pelo sistema de coleta: cria ou atualiza pelo par (fonte, id externo), troca praças e documentos e grava o histórico de preço e status |

O navegador não lê nenhuma tabela de lotes, só chama as funções. Quando uma praça passa, o preço do lote é recalculado na busca seguinte (só os lotes vencidos) e, se a extensão pg_cron estiver ligada, também de hora em hora. O sistema de coleta usa o papel `apex_worker` (crie um login que herde dele, só no servidor) ou a chave secreta num servidor, nunca no navegador.

**4. Autenticação no painel.**
- Authentication → URL Configuration: *Site URL* `http://localhost:5173` e, em *Redirect URLs*, `http://localhost:5173/**` (depois, o domínio de produção).
- Authentication → Sign In / Providers → Email: deixe **Confirm email** ligado e, em *Password requirements*, mínimo de 8 caracteres com minúsculas, maiúsculas, números e símbolos (as mesmas regras do site). Ligue também **Secure password change** e, no plano Pro, **Prevent use of leaked passwords**.
- O envio de e-mail padrão do Supabase tem limite baixo por hora e serve só para testes. Antes de abrir para alunos, configure um SMTP próprio em Authentication → Emails.
- Depois de `20261218000000_lots_type_outro.sql`, rode [supabase/migrations/20261218120000_redeem_confirmed_email.sql](supabase/migrations/20261218120000_redeem_confirmed_email.sql): um código gerado com o e-mail do comprador só ativa a conta com esse e-mail **confirmado**.

### Nova senha pelo e-mail

Fluxo: `/entrar` → "Esqueci minha senha" (`/recuperar-senha`) → e-mail → o link abre `/redefinir-senha` → nova senha forte com confirmação → sucesso, e as sessões em outros aparelhos são encerradas. A tela de pedido responde igual exista ou não a conta.

O link do e-mail pode chegar de três jeitos; a tela aceita os três ([src/lib/authLink.ts](src/lib/authLink.ts)):

| Link | Quando | Observação |
| --- | --- | --- |
| `?token_hash=…&type=recovery` | Modelo de e-mail recomendado (abaixo) | Funciona em qualquer navegador ou aparelho. O token só é gasto quando o aluno salva a senha, então antivírus de e-mail (como o do Outlook/Hotmail) que "abrem" o link antes não o invalidam |
| `?code=…` | Modelo padrão do Supabase (`{{ .ConfirmationURL }}`) | Só funciona no mesmo navegador em que a senha foi pedida (fluxo PKCE) |
| `?error=…` ou `#error=…` | Link expirado, já usado ou recusado | A tela explica e oferece "Pedir novo link" |

Se o link cair em outra página (a URL de `/redefinir-senha` faltando nas Redirect URLs faz o Supabase mandar para a Site URL), o site leva o aluno à tela de nova senha mesmo assim.

**Modelo do e-mail (recomendado).** Authentication → Emails → Templates → **Reset Password**, troque o link por:

```html
<h2>Criar nova senha</h2>
<p>Recebemos um pedido para criar uma nova senha no Apex Leilões.</p>
<p><a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery">Criar nova senha</a></p>
<p>Se você não pediu, ignore este e-mail: sua senha continua a mesma.</p>
```

`{{ .RedirectTo }}` é o endereço de `/redefinir-senha` que o site envia (com a base do GitHub Pages, quando houver).

### Proteção contra robôs e acessos indevidos

| Camada | Onde | O que faz |
| --- | --- | --- |
| Dados | Banco (RLS e funções) | O navegador não lê tabela nenhuma, só o próprio perfil. Toda função de leitura chama `assert_active_member`: conta criada direto pela API, sem código válido, não vê nada. O `npm run test:db` varre as permissões e falha se algo nascer liberado |
| CAPTCHA | Supabase Auth + Cloudflare Turnstile | Cadastro, login, pedido de nova senha e reenvio da confirmação mandam o token (`captchaToken`); o Supabase confere no servidor, inclusive para quem chama a API direto. Liga com `VITE_TURNSTILE_SITE_KEY` (site key pública) + o CAPTCHA ligado no Supabase. Sem a variável, ou no modo simulado, o site funciona sem CAPTCHA |
| Formulários | `src/lib/botGuard.ts`, `useBotShield` | Campo isca invisível (honeypot) e tempo mínimo de preenchimento. Robô que preenche o campo isca recebe a resposta de sempre e nada vai ao servidor |
| Limites | Supabase Auth → Rate Limits | Limites por IP de login, cadastro, e-mails e verificações |
| Rotas | `src/auth/guards.tsx` | Visitante vai para `/entrar`, conta sem código para `/ativar`; volta do login só para caminhos internos (`safeRedirect`) |
| Navegador | `vercel.json` (Vercel) e `<meta>` do build (Pages) | CSP só com o próprio site, o Supabase e o Turnstile; sem iframe de terceiros (`frame-ancestors 'none'`, `X-Frame-Options: DENY`), `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS e `noindex` |
| Buscadores | `index.html`, `X-Robots-Tag`, `public/robots.txt` | O site todo fica fora dos buscadores; as áreas de aluno e as telas de conta nem são visitadas por robôs que respeitam o `robots.txt` |

A chave **secreta** do Turnstile vai só no painel do Supabase; se ela aparecer no `.env`, o app se recusa a iniciar, como já acontece com a `sb_secret_` e a `service_role`.

**Fluxo:** cadastro → e-mail de confirmação → o link abre `/ativar` já logado → código → acesso liberado. Contas criadas pelo painel do Supabase, sem os dados do cadastro, são recusadas pelo gatilho: crie as contas pelo site.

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
| `/redefinir-senha` | Tela aberta pelo link do e-mail: nova senha forte com confirmação. Link expirado ou inválido mostra o motivo e "Pedir novo link" | Todos |
| `/termos`, `/privacidade` | Minutas dos Termos de Uso e da Política de Privacidade (LGPD), para revisão jurídica | Todos |
| `/busca` | Busca com filtros (cidade, tipo, preço, desconto, data da praça, modalidade, pagamento, fonte) e ordenação. Os filtros ficam na URL, então uma busca pode ser compartilhada | Aluno ativo |
| `/imovel/:id` | Resumo do imóvel: dados, pontos de atenção, documentos, fontes, histórico, praças e botão "Ver no leiloeiro" | Aluno ativo |
| `/ir/:id` | Saída para o leiloeiro em página própria: a mesma tela do popup "Ver no leiloeiro" (registra o clique e mostra o link do lote gravado no banco). Usada no Ctrl+clique e na volta do login; o clique comum abre o popup na mesma página | Aluno ativo |
| `/fontes` | Painel interno de saúde das fontes e da coleta | Aluno ativo |

## Stack

React 19, Vite 8, TypeScript (strict), React Router 7, Tailwind CSS 4, Lucide e fontes servidas localmente via `@fontsource` (Montserrat e Inter, conforme o plano). Testes com Vitest.

## Estrutura

```
src/
├── auth/            # contrato (types.ts), Supabase (supabaseAuth.ts), simulação (mockAuth.ts), guards
supabase/migrations/ # SQL do banco: perfis, códigos de acesso, lotes e funções
supabase/seed/       # imóveis fictícios de demonstração (gerado por npm run db:seed)
scripts/db/          # validação do banco em Postgres local (npm run test:db) e gerador do seed
├── data/            # tipos, dados fictícios, conteúdo do curso e repository.ts (Supabase ou simulação)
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

- **Camada de dados isolada.** As telas leem dados só por [src/data/repository.ts](src/data/repository.ts), que escolhe o Supabase ([supabaseRepository.ts](src/data/supabaseRepository.ts)) ou a simulação ([mockRepository.ts](src/data/mockRepository.ts)). As duas seguem as mesmas regras e o `npm run test:db` confere que devolvem o mesmo resultado, campo a campo.
- **Busca sem sobrecarga.** O banco filtra, ordena e pagina; o site recebe só os 12 imóveis da página (cerca de 9 KB) e o total, numa chamada. A lista não traz link, documentos nem histórico: isso só vem na página do imóvel. Páginas já vistas ficam 1 minuto em cache, a próxima é carregada antes do clique, e mudar um filtro cancela a busca anterior. A página fica na URL (`?pagina=2`), então dá para compartilhar e o voltar do navegador funciona.
- **Situação da praça.** Cada card mostra se a praça está marcada (com contagem regressiva), acontecendo hoje (selo "Praça em andamento") ou encerrada (card esmaecido com cadeado, "aguardando resultado"). Encerrados ficam no fim da lista. Em todos os casos, o card e o botão "Ver no leiloeiro" continuam funcionando.
- **Regras de negócio puras e testadas.** O preço vigente (lance atual, senão o mínimo da praça vigente, senão o valor da venda direta) e o desconto (`1 − preço / avaliação`, vazio quando não há avaliação) ficam em [src/lib/pricing.ts](src/lib/pricing.ts), com testes.
- **Filtros vindos da URL são tratados como entrada não confiável.** Só valores de listas conhecidas são aceitos; o resto é descartado ([src/lib/filters.ts](src/lib/filters.ts)).
- **Sem fotos de terceiros nos imóveis**, como pede o plano. No lugar entra um mapa escuro abstrato, gerado a partir do id do lote, com o ícone do tipo de imóvel. Ele não representa a localização real.
- **Autenticação isolada.** As telas usam só `useAuth()`. [src/auth/backend.ts](src/auth/backend.ts) escolhe o Supabase ([supabaseAuth.ts](src/auth/supabaseAuth.ts)) ou a simulação ([mockAuth.ts](src/auth/mockAuth.ts)). Status, plano e uso do código só mudam por funções no banco; o navegador não consegue se promover a aluno ativo. A trava das rotas no front é experiência de uso: quando os imóveis forem para o banco, as views precisam exigir `profiles.status = 'active'` (RLS).
- **Validação dos formulários testada.** E-mail, senha forte (8+ caracteres, maiúscula, minúscula, número e símbolo; máximo de 72, o limite do bcrypt), nome, idade mínima de 18 anos, código e redirecionamento seguro depois do login (só caminhos internos) ficam em [src/lib/validation.ts](src/lib/validation.ts), com testes.
- **Aceite registrado.** O cadastro guarda a versão e a data do aceite dos Termos e da Política. O consentimento para receber novidades é separado, opcional e começa desmarcado.
- **Nova senha sem depender do navegador.** O link recomendado traz o token (`token_hash`), trocado pela sessão só quando o aluno salva a senha. Os parâmetros saem da URL logo depois de lidos, e a mensagem de erro do link nunca é mostrada como veio (só o código, de uma lista conhecida). Depois de salvar, as outras sessões da conta são encerradas.
- **Sem revelar quem tem conta.** "Esqueci minha senha" e o cadastro de um e-mail que já existe respondem do mesmo jeito que para um e-mail novo.
- **Cabeçalhos e CSP testados.** A CSP sai de [src/lib/security.ts](src/lib/security.ts): o build põe na `<meta>`, e um teste confere que o `vercel.json` manda a mesma política.
- **Marca provisória.** O logotipo oficial em SVG ainda não foi recebido; [src/components/ui/BrandMark.tsx](src/components/ui/BrandMark.tsx) é o único ponto a trocar.

## Créditos

Foto de Curitiba no topo da página inicial: [Wilfredor, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Curitiba_Skyline_2.jpg), domínio público (CC0).
