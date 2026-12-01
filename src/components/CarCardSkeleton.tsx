export function CarCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col overflow-hidden rounded-2xl border border-[#262629] bg-[#161618]"
    >
      <div className="aspect-[16/10] w-full animate-pulse bg-[#1E1E22]" />
      <div className="flex flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="w-2/3 space-y-2">
            <div className="h-3 w-16 animate-pulse rounded bg-[#262629]" />
            <div className="h-5 w-36 animate-pulse rounded bg-[#262629]" />
          </div>
          <div className="h-4 w-10 animate-pulse rounded bg-[#262629]" />
        </div>
        <div className="mt-4 flex items-center gap-4">
          <div className="h-3.5 w-20 animate-pulse rounded bg-[#262629]" />
          <div className="h-3.5 w-24 animate-pulse rounded bg-[#262629]" />
        </div>
        <div className="mt-5 flex justify-end gap-2 border-t border-[#262629] pt-4">
          <div className="h-7 w-16 animate-pulse rounded-full bg-[#262629]" />
          <div className="h-7 w-18 animate-pulse rounded-full bg-[#262629]" />
        </div>
      </div>
    </div>
  );
}
