import fs from "node:fs";
import path from "node:path";
import type { Book } from "./types";

const COVER_DIR = path.join(process.cwd(), "public", "covers");
const COVER_EXTS = [".jpg", ".jpeg", ".png", ".webp", ".avif"];

function publicFileExists(urlPath: string): boolean {
  const normalized = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, "");
  const full = path.join(process.cwd(), "public", normalized);
  if (!full.startsWith(path.join(process.cwd(), "public"))) return false;
  return fs.existsSync(full);
}

export function resolveCover(book: Pick<Book, "slug" | "cover">): string | null {
  if (book.cover && publicFileExists(book.cover)) return book.cover;
  for (const ext of COVER_EXTS) {
    const candidate = `/covers/${book.slug}${ext}`;
    if (fs.existsSync(path.join(COVER_DIR, `${book.slug}${ext}`))) return candidate;
  }
  return null;
}
