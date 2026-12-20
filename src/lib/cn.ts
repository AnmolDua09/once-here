/** Join class names, skipping falsy values. Small enough that we don't need a library. */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
