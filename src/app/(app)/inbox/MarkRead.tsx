"use client";

import { useEffect } from "react";
import { markAllRead } from "./actions";

/** Marks notifications read once the inbox has actually been shown to the person. */
export function MarkRead({ hasUnread }: { hasUnread: boolean }) {
  useEffect(() => {
    if (hasUnread) void markAllRead();
  }, [hasUnread]);
  return null;
}
