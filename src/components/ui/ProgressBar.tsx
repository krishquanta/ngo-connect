import { cn } from '@/lib/utils'

interface ProgressBarProps {
  value: number // 0–100
  className?: string
  color?: string
  label?: string
}

export default function ProgressBar({ value, className, color = '#C4714A', label }: ProgressBarProps) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      {label && <span className="text-xs text-[#9A9894]">{label}</span>}
      <div className="h-2 bg-[#E8E6E1] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }}
        />
      </div>
    </div>
  )
}
