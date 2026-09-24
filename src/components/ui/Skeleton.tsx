import { cn } from '@/lib/utils'

export function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn('animate-pulse bg-[#E8E6E1] rounded-2xl', className)} />
  )
}

export function CampaignCardSkeleton() {
  return (
    <div className="bg-white rounded-[20px] overflow-hidden shadow-card">
      <Skeleton className="w-full h-52 rounded-none" />
      <div className="p-4 space-y-2">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-1/3" />
        <div className="flex gap-2 pt-2">
          <Skeleton className="h-8 w-20 rounded-full" />
          <Skeleton className="h-8 flex-1 rounded-[12px]" />
        </div>
      </div>
    </div>
  )
}
