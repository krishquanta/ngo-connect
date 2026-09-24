import { cn } from '@/lib/utils'
import { ButtonHTMLAttributes, forwardRef } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'sage' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  fullWidth?: boolean
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>((
  { className, variant = 'primary', size = 'md', loading, fullWidth, children, disabled, ...props },
  ref
) => {
  const base = 'inline-flex items-center justify-center font-semibold transition-all duration-200 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none select-none'
  const variants = {
    primary:   'bg-[#1A1A1A] text-[#F5F4F0] shadow-button hover:bg-[#2a2a2a]',
    secondary: 'bg-[#E8E6E1] text-[#1A1A1A] hover:bg-[#d8d6d1]',
    ghost:     'bg-transparent text-[#1A1A1A] hover:bg-[#E8E6E1]',
    sage:      'bg-[#6B8F71] text-white shadow-button hover:bg-[#5a7d60]',
    danger:    'bg-[#C4714A] text-white shadow-button hover:bg-[#b36040]',
  }
  const sizes = {
    sm: 'text-sm px-4 py-2.5 rounded-[12px]',
    md: 'text-sm px-6 py-3.5 rounded-[14px]',
    lg: 'text-base px-8 py-4 rounded-[16px]',
  }

  return (
    <button
      ref={ref}
      className={cn(base, variants[variant], sizes[size], fullWidth && 'w-full', className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span className="flex items-center gap-2">
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
          </svg>
          {children}
        </span>
      ) : children}
    </button>
  )
})

Button.displayName = 'Button'
export default Button
