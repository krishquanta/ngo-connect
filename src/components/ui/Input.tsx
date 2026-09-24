import { cn } from '@/lib/utils'
import { InputHTMLAttributes, forwardRef, TextareaHTMLAttributes } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, ...props }, ref) => (
    <div className="flex flex-col gap-1.5">
      {label && <label className="text-xs font-semibold text-[#1A1A1A] uppercase tracking-wider">{label}</label>}
      <input
        ref={ref}
        className={cn(
          'w-full bg-[#E8E6E1] rounded-[14px] px-4 py-3.5 text-[#1A1A1A] text-base placeholder:text-[#9A9894] outline-none focus:ring-2 focus:ring-[#1A1A1A] transition-all',
          error && 'ring-2 ring-[#C4714A]',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-[#C4714A] font-medium">{error}</p>}
      {hint && !error && <p className="text-xs text-[#9A9894]">{hint}</p>}
    </div>
  )
)
Input.displayName = 'Input'

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, ...props }, ref) => (
    <div className="flex flex-col gap-1.5">
      {label && <label className="text-xs font-semibold text-[#1A1A1A] uppercase tracking-wider">{label}</label>}
      <textarea
        ref={ref}
        className={cn(
          'w-full bg-[#E8E6E1] rounded-[14px] px-4 py-3.5 text-[#1A1A1A] text-base placeholder:text-[#9A9894] outline-none focus:ring-2 focus:ring-[#1A1A1A] transition-all resize-none',
          error && 'ring-2 ring-[#C4714A]',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-[#C4714A] font-medium">{error}</p>}
    </div>
  )
)
Textarea.displayName = 'Textarea'
