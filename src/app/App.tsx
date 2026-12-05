import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'

import { PwaOfflineNotice } from '@/features/pwa/PwaOfflineNotice'

import { queryClient } from '@/lib/query-client'

import { router } from './router'

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <PwaOfflineNotice />
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}
