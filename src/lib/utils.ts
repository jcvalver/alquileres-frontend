import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function isSafeUrl(u?: string | null): boolean {
  if (!u) return false;
  const s = String(u).trim();
  if (!s) return false;

  // allow blob previews and image data URIs used for previews
  if (s.startsWith("blob:")) return true;
  if (s.startsWith("data:image/")) return true;

  try {
    const url = new URL(s, typeof window !== "undefined" ? window.location.origin : undefined);
    const p = url.protocol.toLowerCase();
    return p === "http:" || p === "https:";
  } catch {
    return false;
  }
}
