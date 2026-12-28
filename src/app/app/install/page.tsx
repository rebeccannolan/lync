import type { Metadata } from 'next'
import { AppHeader } from '@/components/app/app-header'
import { InstallSteps } from '@/components/app/install-steps'

export const metadata: Metadata = { title: 'Add Lync to your home screen' }

export default function AppInstallPage() {
  return (
    <>
      <AppHeader title="Get the app" intro="Put Lync on your home screen in two steps." />
      <main className="mx-auto max-w-xl px-4 pt-6">
        <InstallSteps />
      </main>
    </>
  )
}
