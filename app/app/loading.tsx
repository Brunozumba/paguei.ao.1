export default function AppLoading() {
  return (
    <div className="flex animate-pulse flex-col gap-6" aria-busy="true" aria-label="A carregar">
      <div className="flex flex-col gap-3">
        <div className="h-3 w-28 rounded-full bg-muted" />
        <div className="h-9 w-72 max-w-full rounded-xl bg-muted" />
        <div className="h-4 w-full max-w-xl rounded-full bg-muted" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="panel h-28" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.55fr_1fr]">
        <div className="panel h-72" />
        <div className="panel h-72" />
      </div>
    </div>
  )
}
