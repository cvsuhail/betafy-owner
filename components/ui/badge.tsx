import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-[#1a73e8] text-white",
        secondary:
          "border-transparent bg-console-pill text-[#174ea6]",
        destructive:
          "border-transparent bg-[#d93025] text-white",
        outline: "border-console-stroke text-console-muted bg-transparent",
        success: "border-transparent bg-[#188038] text-white",
        warning: "border-transparent bg-[#fbbc04] text-[#202124]",
        neutral: "border-transparent bg-[#f1f3f4] text-[#202124]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }

