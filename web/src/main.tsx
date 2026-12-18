import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createRouter } from '@tanstack/react-router'

import { routeTree } from '@/routeTree.gen'

import '@/index.css'

const mQueryClient = new QueryClient()
const mRouter = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof mRouter
  }
}

const mRootElement = document.getElementById('root')
if (mRootElement === null) throw new Error('Missing #root element')

createRoot(mRootElement).render(
  <StrictMode>
    <QueryClientProvider client={mQueryClient}>
      <RouterProvider router={mRouter} />
    </QueryClientProvider>
  </StrictMode>,
)
