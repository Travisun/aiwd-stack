import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("animate-pulse rounded-md bg-[var(--secondary)]", className)}
      {...props}
    />
  );
}

export { Skeleton };
