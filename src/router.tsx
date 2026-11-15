import { lazy } from 'react'
import { createBrowserRouter } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout'
import HomePage from '@/pages/HomePage'

// Telas internas carregadas sob demanda: a página inicial fica mais leve.
const SearchPage = lazy(() => import('@/pages/SearchPage'))
const LotPage = lazy(() => import('@/pages/LotPage'))
const RedirectPage = lazy(() => import('@/pages/RedirectPage'))
const AdminPage = lazy(() => import('@/pages/AdminPage'))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'))

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'busca', element: <SearchPage /> },
      { path: 'imovel/:id', element: <LotPage /> },
      { path: 'ir/:id', element: <RedirectPage /> },
      { path: 'fontes', element: <AdminPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
