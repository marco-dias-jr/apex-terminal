export default function ReservationsLoading() {
  return (
    <div className="min-h-screen bg-black" aria-busy="true">
      <div className="h-[69px] border-b border-neutral-800 bg-black" />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="h-9 w-64 animate-pulse rounded-[2px] bg-neutral-900" />
        <div className="h-20 animate-pulse rounded-[2px] border border-neutral-800 bg-neutral-950" />
        <div className="space-y-3 rounded-[2px] border border-neutral-800 bg-neutral-950 p-5">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="h-12 animate-pulse rounded-[2px] bg-neutral-900"
            />
          ))}
        </div>
      </main>
    </div>
  );
}
