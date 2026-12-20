import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "accent" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-[3px] font-medium transition-[background-color,box-shadow,transform,color] duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  // Ink on paper: the main action on a page.
  primary: "bg-ink text-paper shadow-paper hover:bg-cobalt",
  // Pencil orange: used rarely (upload, the landing CTA). Graphite text keeps contrast readable.
  accent: "bg-pencil text-graphite shadow-paper hover:bg-[#ff7a1f]",
  secondary: "border-[1.5px] border-ink bg-paper/80 text-ink hover:bg-graph/40",
  ghost: "text-ink underline-offset-4 hover:underline hover:decoration-pencil hover:decoration-2",
  danger: "border-[1.5px] border-red-700 bg-paper/80 text-red-700 hover:bg-red-50",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-sm",
  md: "h-11 px-5 text-[15px]",
  lg: "h-13 px-7 text-base",
};

type Common = { variant?: ButtonVariant; size?: ButtonSize };

export function buttonClasses({ variant = "primary", size = "md" }: Common = {}, className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

export function Button({ variant, size, className, type = "button", ...props }: Common & ComponentProps<"button">) {
  return <button type={type} className={buttonClasses({ variant, size }, className)} {...props} />;
}

export function ButtonLink({ variant, size, className, ...props }: Common & ComponentProps<typeof Link>) {
  return <Link className={buttonClasses({ variant, size }, className)} {...props} />;
}
