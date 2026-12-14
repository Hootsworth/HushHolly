import RootLayout from './(frontend)/layout'
import NotFound from './(frontend)/not-found'

export const metadata = { title: 'Page not found — Hush Holly' }

export default function GlobalNotFound() {
  return (
    <RootLayout>
      <NotFound />
    </RootLayout>
  )
}
