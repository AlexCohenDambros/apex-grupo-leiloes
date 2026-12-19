/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
  /** Nome antigo da chave pública; aceito se a publishable não estiver definida. */
  readonly VITE_SUPABASE_ANON_KEY?: string
  /** "mock" força a autenticação simulada, mesmo com o Supabase configurado. */
  readonly VITE_AUTH_MODE?: string
  /** Site key (pública) do Cloudflare Turnstile. Sem ela, os formulários não pedem CAPTCHA. */
  readonly VITE_TURNSTILE_SITE_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
