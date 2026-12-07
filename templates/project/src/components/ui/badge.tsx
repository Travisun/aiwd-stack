import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/*
 * 状态徽章：rounded-full 药丸 + 状态色 inset 1px 环（color-mix 低饱和），
 * 检查项 pass/warn/fail 与扫描状态共用同一套视觉语言。
 */
const badgeVariants = cva(
  "inline-flex h-5 items-center gap-1 rounded-full px-2 text-xs font-medium leading-none transition-colors [&_svg]:size-3",
  {
    variants: {
      variant: {
        default:
          "text-muted-foreground shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--muted-foreground)_20%,transparent)]",
        outline:
          "text-muted-foreground shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--muted-foreground)_20%,transparent)]",
        success:
          "text-[var(--success)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--success)_30%,transparent)]",
        warning:
          "text-[var(--warning)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--warning)_30%,transparent)]",
        destructive:
          "text-[var(--destructive)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--destructive)_30%,transparent)]",
        accent:
          "bg-secondary text-secondary-foreground",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
