"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { SelectField, TextArea, TextField } from "@/components/ui/Field";
import type { FormState } from "./actions";

type Props = {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  submitLabel: string;
  defaults?: { title: string; description: string | null; eventDate: string | null; visibility?: "private" | "friends" };
  onDone?: () => void;
};

/** Shared by "new album" and "edit album". */
export function AlbumForm({ action, submitLabel, defaults }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <TextField label="Album name" name="title" required maxLength={80} defaultValue={defaults?.title} placeholder="Farewell night" />
      <TextArea label="Description (optional)" name="description" maxLength={500} defaultValue={defaults?.description ?? ""} placeholder="What happened, who was there…" />
      <TextField label="Event date (optional)" name="eventDate" type="date" defaultValue={defaults?.eventDate ?? ""} />
      <SelectField
        label="Who can see this album"
        name="visibility"
        defaultValue={defaults?.visibility ?? "private"}
        hint="Either way, anyone you tag can see the photos they're in."
      >
        <option value="private">Only me</option>
        <option value="friends">All my friends</option>
      </SelectField>
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : submitLabel}
      </Button>
    </form>
  );
}
