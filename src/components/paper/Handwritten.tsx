import type { ElementType, ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Handwritten annotation in Caveat. Use for captions and notes, never for controls. */
export function Handwritten({
  children,
  as: Tag = "span",
  className,
}: {
  children: ReactNode;
  as?: ElementType;
  className?: string;
}) {
  return <Tag className={cn("font-hand leading-tight text-cobalt", className)}>{children}</Tag>;
}
