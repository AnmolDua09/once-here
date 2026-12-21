import type { Metadata } from "next";
import { Handwritten } from "@/components/paper";
import { Button } from "@/components/ui/Button";
import { listConnections } from "@/lib/social";
import { PersonRow } from "../PersonRow";
import { removeFriend, respondToRequest } from "./actions";
import { AddFriendForm } from "./AddFriendForm";

export const metadata: Metadata = { title: "Friends" };

export default async function FriendsPage() {
  const { friends, incoming, outgoing } = await listConnections();

  return (
    <main className="mx-auto max-w-5xl px-5 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">Friends</h1>
      <p className="mt-1 text-sm text-graphite/70">
        Friends can see albums you share with friends, and you can tag them in your photos.
      </p>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-10">
          {incoming.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold">Requests for you</h2>
              <ul className="divide-y divide-graph">
                {incoming.map(({ connectionId, person }) => (
                  <PersonRow key={connectionId} person={person}>
                    <form action={respondToRequest.bind(null, connectionId, true)}>
                      <Button size="sm" type="submit">Accept</Button>
                    </form>
                    <form action={respondToRequest.bind(null, connectionId, false)}>
                      <Button size="sm" variant="ghost" type="submit">Decline</Button>
                    </form>
                  </PersonRow>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2 className="text-lg font-semibold">Your friends ({friends.length})</h2>
            {friends.length === 0 ? (
              <Handwritten as="p" className="mt-3 text-2xl">no friends added yet. start with your best one →</Handwritten>
            ) : (
              <ul className="divide-y divide-graph">
                {friends.map(({ connectionId, person }) => (
                  <PersonRow key={connectionId} person={person}>
                    {person && (
                      <form action={removeFriend.bind(null, person.id)}>
                        <Button size="sm" variant="ghost" type="submit">Remove</Button>
                      </form>
                    )}
                  </PersonRow>
                ))}
              </ul>
            )}
          </section>

          {outgoing.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold">Waiting for them</h2>
              <ul className="divide-y divide-graph">
                {outgoing.map(({ connectionId, person }) => (
                  <PersonRow key={connectionId} person={person}>
                    {person && (
                      <form action={removeFriend.bind(null, person.id)}>
                        <Button size="sm" variant="ghost" type="submit">Cancel</Button>
                      </form>
                    )}
                  </PersonRow>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="h-fit bg-white p-6 shadow-paper">
          <h2 className="mb-1 text-lg font-semibold">Add a friend</h2>
          <p className="mb-4 text-sm text-graphite/60">Use the email they signed in with. They need to have joined once here first.</p>
          <AddFriendForm />
        </aside>
      </div>
    </main>
  );
}
