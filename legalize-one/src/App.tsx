import { RouterProvider } from 'react-router'
import { DemoBanner } from '@/demo/DemoBanner'
import { router } from '@/routes'
import { TenantProvider } from '@/tenant/TenantProvider'

export default function App() {
  return (
    <TenantProvider>
      <DemoBanner />
      <RouterProvider router={router} />
    </TenantProvider>
  )
}
