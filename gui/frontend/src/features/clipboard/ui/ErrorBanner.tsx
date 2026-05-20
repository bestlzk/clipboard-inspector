export function ErrorBanner({ message }: { message: string }) {
  if (!message) return null
  return (
    <div className="border-b bg-destructive/10 px-4 py-2 text-sm text-destructive">
      <div className="mx-auto max-w-[1400px]">{message}</div>
    </div>
  )
}

