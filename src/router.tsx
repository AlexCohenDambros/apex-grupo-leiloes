import { lazy } from 'react'
import { createBrowserRouter } from 'react-router'
import { ROUTER_BASENAME } from '@/lib/basePath'
import { AppLayout } from '@/components/layout/AppLayout'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { GuestOnly, RequireMember } from '@/auth/guards'
import HomeRoute from '@/pages/HomeRoute'
import RouteErrorPage from '@/pages/RouteErrorPage'

// Telas carregadas sob demanda: a primeira tela fica mais leve.
const SearchPage = lazy(() => import('@/pages/SearchPage'))
const LotPage = lazy(() => import('@/pages/LotPage'))
const RedirectPage = lazy(() => import('@/pages/RedirectPage'))
const AdminPage = lazy(() => import('@/pages/AdminPage'))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'))
const LegalPage = lazy(() => import('@/pages/LegalPage'))
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'))
const SignUpPage = lazy(() => import('@/pages/auth/SignUpPage'))
const ActivatePage = lazy(() => import('@/pages/auth/ActivatePage'))
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('@/pages/auth/ResetPasswordPage'))

// Um erro numa tela aparece dentro do layout (errorElement da rota sem caminho logo abaixo dele);
// o errorElement do próprio layout cobre um erro no cabeçalho ou no rodapé.
export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        errorElement: <RouteErrorPage />,
        children: [
          { index: true, element: <HomeRoute /> },
          { path: 'termos', element: <LegalPage doc="termos" /> },
          { path: 'privacidade', element: <LegalPage doc="privacidade" /> },
          {
            // Só alunos com conta ativada (cadastro + código válido).
            element: <RequireMember />,
            children: [
              { path: 'busca', element: <SearchPage /> },
              { path: 'imovel/:id', element: <LotPage /> },
              { path: 'ir/:id', element: <RedirectPage /> },
              { path: 'fontes', element: <AdminPage /> },
            ],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
  {
    element: <AuthLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        errorElement: <RouteErrorPage />,
        children: [
          {
            element: <GuestOnly />,
            children: [
              { path: 'entrar', element: <LoginPage /> },
              { path: 'cadastro', element: <SignUpPage /> },
              { path: 'recuperar-senha', element: <ForgotPasswordPage /> },
            ],
          },
          { path: 'ativar', element: <ActivatePage /> },
          { path: 'redefinir-senha', element: <ResetPasswordPage /> },
        ],
      },
    ],
  },
], { basename: ROUTER_BASENAME })
