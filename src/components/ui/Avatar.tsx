import { cn, getInitials } from '@/lib/utils'
import Image from 'next/image'

interface AvatarProps {
  src?: string | null
  name: string
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

const sizes = {
  xs: 'w-6 h-6 text-[9px]',
  sm: 'w-8 h-8 text-[11px]',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-lg',
  xl: 'w-20 h-20 text-2xl',
}

const pxSizes = { xs: 24, sm: 32, md: 40, lg: 56, xl: 80 }

export default function Avatar({ src, name, size = 'md', className }: AvatarProps) {
  const initials = getInitials(name)
  return (
    <div className={cn(
      'rounded-full bg-[#6B8F71] text-white font-bold flex items-center justify-center overflow-hidden shrink-0 ring-2 ring-[#F5F4F0]',
      sizes[size],
      className
    )}>
      {src ? (
        <Image src={src} alt={name} width={pxSizes[size]} height={pxSizes[size]} className="object-cover w-full h-full" />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  )
}

export function AvatarGroup({ profiles, max = 4 }: { profiles: { name: string; avatar_url?: string | null }[]; max?: number }) {
  const shown = profiles.slice(0, max)
  const rest = profiles.length - max
  return (
    <div className="flex -space-x-2">
      {shown.map((p, i) => (
        <Avatar key={i} src={p.avatar_url} name={p.name} size="sm" />
      ))}
      {rest > 0 && (
        <div className="w-8 h-8 rounded-full bg-[#E8E6E1] text-[#1A1A1A] text-[11px] font-bold flex items-center justify-center ring-2 ring-[#F5F4F0]">
          +{rest}
        </div>
      )}
    </div>
  )
}
