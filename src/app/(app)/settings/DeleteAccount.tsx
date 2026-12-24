"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { deleteAccount, type DeleteState } from "./actions";

export function DeleteAccount() {
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteAccount, {});
  return (
    <form action={action} className="mt-4 flex max-w-sm flex-col gap-3">
      <TextField label='Type "delete" to confirm' name="confirm" autoComplete="off" autoCapitalize="none" required error={state.error} />
      <Button type="submit" variant="danger" disabled={pending}>
        {pending ? "Deleting everything…" : "Delete my account"}
      </Button>
    </form>
  );
}
