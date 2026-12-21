import type { Metadata } from "next";
import Link from "next/link";
import { Handwritten, Sparkle } from "@/components/paper";
import { Button } from "@/components/ui/Button";
import { listConnections, listNotifications, type NotificationItem } from "@/lib/social";
import { respondToRequest } from "../friends/actions";
import { Avatar } from "../PersonRow";
import { MarkRead } from "./MarkRead";

export const metadata: Metadata = { title: "Inbox" };

function timeAgo(iso: string) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function text(n: NotificationItem) {
  const name = n.actor?.full_name ?? "Someone";
  switch (n.type) {
    case "connection_request":
      return `${name} wants to be friends`;
    case "connection_accepted":
      return `${name} accepted your friend request`;
    case "tagged":
      return `${name} tagged you in a photo`;
  }
}

export default async function InboxPage() {
  const [notifications, { incoming }] = await Promise.all([listNotifications(), listConnections()]);
  const pendingFrom = new Map(incoming.flatMap((r) => (r.person ? [[r.person.id, r.connectionId] as const] : [])));

  return (
    <main className="mx-auto max-w-2xl px-5 py-8">
      <MarkRead hasUnread={notifications.some((n) => !n.read)} />
      <h1 className="text-3xl font-semibold tracking-tight">Inbox</h1>

      {notifications.length === 0 ? (
        <Handwritten as="p" className="mt-8 text-3xl">all quiet here.</Handwritten>
      ) : (
        <ul className="mt-6 divide-y divide-graph bg-white shadow-paper">
          {notifications.map((n) => {
            const connectionId = n.type === "connection_request" && n.actor ? pendingFrom.get(n.actor.id) : undefined;
            return (
              <li key={n.id} className="flex items-center gap-3 p-4">
                <Avatar person={n.actor} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-[15px]">
                    {!n.read && <Sparkle className="size-3 shrink-0" label="New" />}
                    <span className={n.read ? "" : "font-medium"}>{text(n)}</span>
                  </p>
                  <p className="text-xs text-graphite/50">{timeAgo(n.createdAt)}</p>
                  {connectionId && (
                    <div className="mt-2 flex gap-2">
                      <form action={respondToRequest.bind(null, connectionId, true)}>
                        <Button size="sm" type="submit">Accept</Button>
                      </form>
                      <form action={respondToRequest.bind(null, connectionId, false)}>
                        <Button size="sm" variant="ghost" type="submit">Decline</Button>
                      </form>
                    </div>
                  )}
                </div>
                {n.type === "tagged" && n.thumbUrl && (
                  <Link href="/memories" className="shrink-0 bg-white p-1 shadow-paper">
                    {/* eslint-disable-next-line @next/next/no-img-element -- signed thumbnail URL */}
                    <img src={n.thumbUrl} alt="" className="size-14 object-cover" />
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
