import ChristmasLoader from '@/components/ChristmasLoader'

export default function Loading() {
  return (
    <main className="grid min-h-dvh place-items-center">
      <ChristmasLoader label="Unwrapping…" large />
    </main>
  )
}
