import { fileURLToPath, URL } from 'node:url'
import { loadEnv, type Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { buildCsp, parseTurnstileSiteKey, supabaseOrigins } from './src/lib/security.ts'

/**
 * Só no build: põe a Content-Security-Policy numa <meta> do index.html, com a origem exata do
 * Supabase do .env (ou dos segredos do GitHub Actions). Serve ao GitHub Pages, que não manda
 * cabeçalhos; na Vercel, o vercel.json manda a mesma política como cabeçalho (e as duas valem).
 * No `npm run dev` fica de fora: o React Refresh usa script inline.
 */
function contentSecurityPolicy(env: Record<string, string>): Plugin {
  const mock = env.VITE_AUTH_MODE === 'mock'
  const connect = mock ? [] : supabaseOrigins(env.VITE_SUPABASE_URL)
  const captcha = !mock && connect.length > 0 && parseTurnstileSiteKey(env.VITE_TURNSTILE_SITE_KEY) !== null
  const csp = buildCsp({ connect, captcha, header: false })
  const meta = `<meta http-equiv="Content-Security-Policy" content="${csp.replace(/"/g, '&quot;')}" />`
  return {
    name: 'apex-content-security-policy',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      // Logo depois do charset e antes de qualquer script ou estilo.
      handler: (html) => {
        if (!html.includes('<meta charset="UTF-8" />')) throw new Error('index.html sem <meta charset="UTF-8" />: a CSP não foi aplicada.')
        return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    ${meta}`)
      },
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), contentSecurityPolicy(loadEnv(mode, process.cwd(), 'VITE_'))],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: { port: 5173, strictPort: true },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
}))
