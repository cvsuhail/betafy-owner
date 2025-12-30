import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-full text-sm font-medium tracking-tight ring-offset-background transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ab4f8] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60 shadow-[0_1px_2px_rgba(60,64,67,0.3)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.5)]",
  {
    variants: {
      variant: {
        default: "bg-[#1a73e8] dark:bg-[#4285f4] text-white shadow-[0_4px_12px_rgba(26,115,232,0.35)] dark:shadow-[0_4px_12px_rgba(66,133,244,0.4)] hover:bg-[#1558b0] dark:hover:bg-[#5a9ef8]",
        destructive:
          "bg-[#d93025] dark:bg-[#ea4335] text-white hover:bg-[#b1271c] dark:hover:bg-[#d33b2c]",
        outline:
          "border border-console-stroke dark:border-[#334155] bg-white dark:bg-[#0f172a] text-console-ink dark:text-[#f1f5f9] hover:bg-console-tint dark:hover:bg-[#1e293b]",
        secondary:
          "bg-console-pill dark:bg-[#1e3a5f] text-[#174ea6] dark:text-[#8ab4f8] hover:bg-[#d2e3fc] dark:hover:bg-[#1e4a7e]",
        tonal: "bg-[#d7e3ff] dark:bg-[#1e3a5f] text-[#174ea6] dark:text-[#8ab4f8] hover:bg-[#c2d6ff] dark:hover:bg-[#1e4a7e]",
        ghost: "text-[#1a73e8] dark:text-[#8ab4f8] hover:bg-console-pill dark:hover:bg-[#1e3a5f]",
        link: "text-[#1a73e8] dark:text-[#8ab4f8] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-5",
        sm: "h-9 px-4",
        lg: "h-11 px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }

