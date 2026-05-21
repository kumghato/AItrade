import * as React from "react"
import { cn } from "@/lib/utils"

function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { variant?: "default" | "secondary" | "destructive" | "outline" | "success" }) {
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-zinc-300 focus:ring-offset-2",
        {
          "border-transparent bg-zinc-50 text-zinc-900 shadow": variant === "default",
          "border-transparent bg-zinc-800 text-zinc-50": variant === "secondary",
          "border-transparent bg-red-900/50 text-red-400": variant === "destructive",
          "border-transparent bg-emerald-900/50 text-emerald-400": variant === "success",
          "text-zinc-50": variant === "outline",
        },
        className
      )}
      {...props}
    />
  )
}

export { Badge }
