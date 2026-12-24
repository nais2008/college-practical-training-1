'use client'

import type { ComponentProps, ReactNode, TextareaHTMLAttributes } from 'react'

import { GlassInput } from '@/components/liquid-glass'

export function FormField({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: ReactNode
}) {
  return (
    <label className="flex flex-col gap-2 text-sm font-semibold text-neutral-800 dark:text-neutral-100">
      {label}
      {children}
      {error && (
        <span className="text-xs font-medium text-rose-500">{error}</span>
      )}
    </label>
  )
}

export function TextAreaField({
  label,
  error,
  ...props
}: {
  label: string
  error?: string
} & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className="flex flex-col gap-2 text-sm font-semibold text-neutral-800 dark:text-neutral-100">
      {label}
      <textarea
        className="focus:border-primary focus:ring-primary/20 min-h-32 w-full resize-y rounded-[20px] border border-black/10 bg-white/60 px-5 py-3.5 text-[16px] font-medium backdrop-blur-md transition outline-none focus:ring-2 dark:border-white/15 dark:bg-white/10 dark:text-white"
        {...props}
      />
      {error && (
        <span className="text-xs font-medium text-rose-500">{error}</span>
      )}
    </label>
  )
}

export function FormInput(props: ComponentProps<typeof GlassInput>) {
  return <GlassInput className="w-full" {...props} />
}
