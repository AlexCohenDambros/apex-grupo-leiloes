import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { router } from './router'
import { AuthProvider } from './auth/AuthProvider'
import './styles/index.css'

const root = document.getElementById('root')
if (!root) throw new Error('Elemento #root não encontrado')

// Contra clickjacking: o site não abre dentro de outra página (iframe). Na Vercel, o cabeçalho
// frame-ancestors 'none' / X-Frame-Options: DENY já barra; no GitHub Pages, que não manda cabeçalhos,
// esta trava é a proteção.
if (window.top !== window.self) {
  root.textContent = 'Por segurança, o Apex Leilões não abre dentro de outra página.'
  throw new Error('Apex Leilões aberto dentro de um iframe: carregamento interrompido.')
}

createRoot(root).render(
  <StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </StrictMode>,
)
