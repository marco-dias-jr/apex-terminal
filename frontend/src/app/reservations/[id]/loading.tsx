export default function ReservationDetailLoading() {
  return (
    <div className="min-h-screen bg-black" aria-busy="true">
      <div className="h-[69px] border-b border-neutral-800 bg-black" />
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <div className="h-10 w-80 animate-pulse rounded-[2px] bg-neutral-900" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="h-44 animate-pulse rounded-[2px] border border-neutral-800 bg-neutral-950" />
          <div className="h-44 animate-pulse rounded-[2px] border border-neutral-800 bg-neutral-950" />
        </div>
        <div className="h-32 animate-pulse rounded-[2px] border border-neutral-800 bg-neutral-950" />
      </main>
    </div>
  );
}
