"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkle } from "@/components/paper/Sparkle";
import { cn } from "@/lib/cn";

const links = [
  { href: "/home", label: "Home" },
  { href: "/albums", label: "Albums" },
  { href: "/memories", label: "Me" },
  { href: "/friends", label: "Friends" },
  { href: "/inbox", label: "Inbox" },
];

/** Active page gets a pencil-orange underline, like marking a notebook tab. */
export function NavLinks({ variant, unread = 0 }: { variant: "top" | "bottom"; unread?: number }) {
  const path = usePathname();
  return (
    <ul className={cn("flex", variant === "top" ? "gap-6" : "justify-around")}>
      {links.map((l) => {
        const active = path === l.href || path.startsWith(`${l.href}/`);
        return (
          <li key={l.href}>
            <Link
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative inline-flex items-center font-medium text-graphite/70 transition-colors hover:text-ink",
                variant === "top" ? "h-16 text-[15px]" : "h-14 px-2 text-sm",
                active && "text-ink after:absolute after:inset-x-0 after:bottom-3 after:h-[3px] after:rounded-full after:bg-pencil",
              )}
            >
              {l.label}
              {l.href === "/inbox" && unread > 0 && <Sparkle className="ml-1 size-3" label={`${unread} new`} />}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
