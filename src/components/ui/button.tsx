import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent tracking-[0.01em] bg-clip-padding font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary font-semibold text-primary-foreground shadow-glow hover:-translate-y-0.5 hover:bg-[color-mix(in_srgb,var(--sl-primary),var(--sl-ink)_14%)]",
        outline: "border-line bg-background font-semibold text-ink hover:border-brand hover:text-brand",
        secondary: "bg-active font-semibold text-brand hover:bg-[color-mix(in_srgb,var(--sl-primary)_18%,var(--sl-background))]",
        ghost: "font-semibold text-brand hover:bg-active",
        destructive: "bg-status-blocked font-semibold text-background hover:-translate-y-0.5",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "min-h-12 gap-2 px-6 text-base",
        xs: "min-h-12 gap-1 px-3 text-base",
        sm: "min-h-12 gap-1.5 px-4 text-base",
        lg: "min-h-14 gap-2 px-6 text-lg",
        icon: "size-12",
        "icon-xs": "size-12",
        "icon-sm": "size-12",
        "icon-lg": "size-14",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
