import { cn } from "@/lib/cn";

/**
 * The four-point star from the logo. Used as the "new" marker
 * (unread notifications, newly shared photos) instead of generic badges.
 */
export function Sparkle({ className, label }: { className?: string; label?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("size-4 fill-pencil", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path d="M12 0C12.9 7.6 15.6 10.9 24 12C15.6 13.1 12.9 16.4 12 24C11.1 16.4 8.4 13.1 0 12C8.4 10.9 11.1 7.6 12 0Z" />
    </svg>
  );
}
