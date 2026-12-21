"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { deleteAlbum, updateAlbum } from "../actions";
import { AlbumForm } from "../AlbumForm";

export function AlbumControls({
  album,
}: {
  album: { id: string; title: string; description: string | null; event_date: string | null; visibility: "private" | "friends" };
}) {
  const [editing, setEditing] = useState(false);
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  function remove() {
    if (!confirm(`Delete "${album.title}" and all its photos? This can't be undone.`)) return;
    startTransition(async () => {
      const res = await deleteAlbum(album.id);
      if (res?.error) setError(res.error);
    });
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" onClick={() => setEditing((e) => !e)}>
          {editing ? "Close" : "Edit details"}
        </Button>
        <Button size="sm" variant="danger" onClick={remove} disabled={busy}>
          {busy ? "Deleting…" : "Delete album"}
        </Button>
      </div>
      {error && <p className="text-sm text-red-700">{error}</p>}
      {editing && (
        <div className="w-full max-w-md bg-white p-5 shadow-paper">
          <AlbumForm
            action={updateAlbum.bind(null, album.id)}
            submitLabel="Save changes"
            defaults={{ title: album.title, description: album.description, eventDate: album.event_date, visibility: album.visibility }}
          />
        </div>
      )}
    </div>
  );
}
