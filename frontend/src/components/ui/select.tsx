import { type SelectHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

export function Select({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "input-base appearance-none bg-card cursor-pointer",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}
