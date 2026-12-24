"use client";

import { useState } from "react";
import type { MemoryTile } from "@/lib/social";
import { PhotoGrid } from "../albums/[id]/PhotoGrid";

const unique = (values: (string | null)[]) => [...new Set(values.filter((v): v is string => Boolean(v)))].sort();

export function MemoriesView({ photos }: { photos: MemoryTile[] }) {
  const [filters, setFilters] = useState({ year: "", uploader: "", album: "" });
  const shown = photos.filter(
    (p) =>
      (!filters.year || p.year === filters.year) &&
      (!filters.uploader || p.uploader === filters.uploader) &&
      (!filters.album || p.album === filters.album),
  );
  const selects = [
    { key: "year", label: "Any year", options: unique(photos.map((p) => p.year)).reverse() },
    { key: "uploader", label: "Anyone", options: unique(photos.map((p) => p.uploader)) },
    { key: "album", label: "Any album", options: unique(photos.map((p) => p.album)) },
  ] as const;

  return (
    <>
      <div className="mb-6 flex flex-wrap gap-2">
        {selects.map((s) =>
          s.options.length > 1 ? (
            <select
              key={s.key}
              aria-label={`Filter by ${s.key}`}
              value={filters[s.key]}
              onChange={(e) => setFilters({ ...filters, [s.key]: e.target.value })}
              className="h-10 max-w-44 rounded-[3px] border-[1.5px] border-graphite/20 bg-white px-2 text-sm"
            >
              <option value="">{s.label}</option>
              {s.options.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          ) : null,
        )}
      </div>
      {shown.length === 0 ? (
        <p className="py-8 text-graphite/70">No photos match these filters.</p>
      ) : (
        // The key resets selection and the viewer when filters change.
        <PhotoGrid key={JSON.stringify(filters)} photos={shown} canManage={false} canRemoveSelf />
      )}
    </>
  );
}
