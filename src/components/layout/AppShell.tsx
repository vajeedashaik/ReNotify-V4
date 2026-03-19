import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { Toaster } from 'react-hot-toast'

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/bills': 'Bill Scanner',
  '/service': 'Service Centres',
  '/iot': 'IoT Health Monitor',
  '/calendar': 'Appointment Calendar',
  '/retailer': 'Retailer Dashboard',
}

export function AppShell() {
  const location = useLocation()
  const title = PAGE_TITLES[location.pathname] ?? 'ReNotify'

  return (
    <div className="flex min-h-screen bg-bg-primary">
      <Sidebar />
      <div className="flex-1 ml-64 flex flex-col">
        <Topbar title={title} />
        <main className="flex-1 p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1f2d45',
            color: '#e2e8f0',
            border: '1px solid #2a3a55',
          },
        }}
      />
    </div>
  )
}
