// Depois do `vite build --base=/apex-grupo-leiloes/` (npm run build:pages).
//
// O GitHub Pages só serve arquivos: abrir /apex-grupo-leiloes/imovel/cx-1 direto (ou recarregar
// a página, ou chegar pelo link de e-mail do Supabase) daria 404. Para qualquer caminho que não
// existe, o Pages devolve o 404.html; sendo uma cópia do index.html, o app carrega e o roteador
// mostra a tela certa. O status HTTP continua 404, o que não importa aqui (o site é noindex).
//
// .nojekyll: o Pages não passa os arquivos pelo Jekyll (que ignoraria nomes começando com "_").
import { copyFileSync, existsSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const dist = fileURLToPath(new URL('../../dist/', import.meta.url))
const index = `${dist}index.html`

if (!existsSync(index)) {
  console.error('dist/index.html não existe: rode o vite build antes.')
  process.exit(1)
}

copyFileSync(index, `${dist}404.html`)
writeFileSync(`${dist}.nojekyll`, '')
console.log('GitHub Pages: dist/404.html e dist/.nojekyll criados.')
