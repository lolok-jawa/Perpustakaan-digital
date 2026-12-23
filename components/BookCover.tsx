import type { Book } from "@/lib/types";
import { resolveCover } from "@/lib/covers";
import { cn } from "@/lib/format";

type CoverBook = Pick<Book, "slug" | "cover" | "title" | "type" | "author">;

export default function BookCover({
  book,
  className,
  imageClassName,
}: {
  book: CoverBook;
  className?: string;
  imageClassName?: string;
}) {
  const url = resolveCover(book);

  return (
    <div
      className={cn(
        "relative aspect-[4/5] overflow-hidden rounded-2xl bg-beige shadow-[0_8px_20px_-12px_rgba(60,40,20,0.35)]",
        className,
      )}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={`Sampul ${book.title}`}
          className={cn("h-full w-full object-cover", imageClassName)}
          loading="lazy"
        />
      ) : (
        <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-maroon to-maroon-dark p-3 text-white">
          <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/70">
            {book.type === "jurnal" ? "Jurnal" : "Buku"}
          </span>
          <span className="line-clamp-4 text-[15px] font-bold leading-tight">
            {book.title}
          </span>
          <span className="line-clamp-1 text-[10px] text-white/70">{book.author}</span>
        </div>
      )}
    </div>
  );
}
