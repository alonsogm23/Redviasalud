import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex min-h-[var(--redvia-control-height)] items-center justify-center gap-[var(--redvia-space-2)] rounded-button px-[var(--redvia-space-4)] py-[var(--redvia-space-2)] text-label font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-55 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary-hover",
        outline: "border border-line bg-white text-ink hover:border-accent hover:bg-mint",
        ghost: "text-ink hover:bg-mint",
        inverse: "bg-white text-ink hover:bg-mint",
      },
      size: {
        default: "",
        lg: "min-h-[var(--redvia-control-height-large)] px-5 text-label sm:px-6 sm:text-[15px]",
        sm: "min-h-[var(--redvia-control-height-compact)] px-3 text-caption",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
)

export function Button({
  className, variant, size, asChild, ...props
}: ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Component = asChild ? Slot : "button"
  return <Component className={cn(buttonVariants({ variant, size, className }))} {...props} />
}
