import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-[#1a73e8] dark:bg-[#4285f4] text-white",
        secondary:
          "border-transparent bg-console-pill dark:bg-[#1e3a5f] text-[#174ea6] dark:text-[#8ab4f8]",
        destructive:
          "border-transparent bg-[#d93025] dark:bg-[#ea4335] text-white",
        outline: "border-console-stroke dark:border-[#334155] text-console-muted bg-transparent",
        success: "border-transparent bg-[#188038] dark:bg-[#34a853] text-white",
        warning: "border-transparent bg-[#fbbc04] dark:bg-[#fbbc04] text-[#202124] dark:text-[#0f172a]",
        neutral: "border-transparent bg-[#f1f3f4] dark:bg-[#1e293b] text-[#202124] dark:text-[#f1f5f9]",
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

