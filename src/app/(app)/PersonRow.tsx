import Image from "next/image";
import type { ReactNode } from "react";
import type { Person } from "@/lib/social";

export function Avatar({ person, size = 40 }: { person: Person | null; size?: number }) {
  if (person?.avatar_url) {
    return (
      <Image src={person.avatar_url} alt="" width={size} height={size} unoptimized className="shrink-0 rounded-full border-2 border-white shadow-paper" style={{ width: size, height: size }} />
    );
  }
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full bg-ink font-semibold text-paper" style={{ width: size, height: size }}>
      {person?.full_name?.[0] ?? "?"}
    </span>
  );
}

export function PersonRow({ person, children }: { person: Person | null; children?: ReactNode }) {
  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar person={person} />
        <div className="min-w-0">
          <p className="truncate font-medium">{person?.full_name ?? "Someone"}</p>
          {person?.college && <p className="truncate text-sm text-graphite/60">{person.college}</p>}
        </div>
      </div>
      {children && <div className="flex shrink-0 gap-2">{children}</div>}
    </li>
  );
}
