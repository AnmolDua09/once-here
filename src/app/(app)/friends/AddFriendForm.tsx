"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { sendFriendRequest, type RequestState } from "./actions";

export function AddFriendForm() {
  const [state, action, pending] = useActionState<RequestState, FormData>(sendFriendRequest, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <TextField label="Friend's Google email" name="email" type="email" inputMode="email" autoComplete="off" placeholder="friend@gmail.com" required />
      {state.message && (
        <p role="status" className={state.ok ? "text-sm text-ink" : "text-sm text-red-700"}>
          {state.message}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "Sending…" : "Send friend request"}
      </Button>
    </form>
  );
}
