import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BookCover from "@/components/BookCover";
import BackButton from "@/components/BackButton";
import PinjamButton from "@/components/PinjamButton";
import { requireUser } from "@/lib/auth";
import { getBook } from "@/lib/db";
import { resolveCover } from "@/lib/covers";
import { addDays, cn, formatDateShort } from "@/lib/format";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const book = getBook(Number(id));
  if (!book) return { title: "Koleksi tidak ditemukan" };
  return { title: book.title };
}

export default async function DetailKoleksiPage({ params }: Params) {
  await requireUser();
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) notFound();

  const book = getBook(numericId);
  if (!book) notFound();

  const isJournal = book.type === "jurnal";
  const available = book.available > 1;
  const oneLeft = book.available === 1;
  const now = new Date();
  const dateLabel = formatDateShort(now);
  const dueLabel = formatDateShort(addDays(now, 5));
  const coverUrl = resolveCover(book);

  return (
    <div className="pb-36">
      <header className="bg-maroon px-5 pb-5 pt-10 text-white">
        <div className="flex items-center gap-4">
          <BackButton className="h-10 w-10 bg-white text-maroon" fallbackHref="/" />
          <h1 className="text-[20px] font-semibold tracking-tight">
            {isJournal ? "Detail Jurnal" : "Detail Buku"}
          </h1>
        </div>
      </header>

      <main className="px-5 pt-6">
        <div className="mx-auto w-[196px]">
          <BookCover
            book={book}
            className="aspect-[2/3] w-full rounded-[14px] shadow-[0_16px_30px_-18px_rgba(60,40,20,0.55)]"
          />
        </div>

        <h2 className="mt-6 text-[24px] font-bold leading-tight tracking-tight text-ink">
          {book.title}
        </h2>

        <div className="mt-2 flex items-start justify-between gap-3">
          <p className="text-[15px] leading-snug text-muted">
            {isJournal ? book.publisher || "UIN Sunan Kalijaga" : book.author}
          </p>
          <span
            className={cn(
              "mt-0.5 shrink-0 rounded-full px-3 py-1 text-[12px] font-semibold",
              isJournal ? "bg-blue-bg text-blue-fg" : "bg-maroon-soft text-maroon",
            )}
          >
            {isJournal ? "Jurnal" : "Buku"}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 rounded-[18px] bg-white p-3 shadow-[0_10px_24px_-20px_rgba(60,40,20,0.5)]">
          <span
            className={cn(
              "rounded-full px-3.5 py-1.5 text-[13px] font-semibold",
              available
                ? "bg-green-bg text-green-fg"
                : oneLeft
                  ? "bg-amber-bg text-amber-fg"
                  : "bg-maroon-soft text-maroon",
            )}
          >
            Stok {book.available}/{book.stock}
          </span>

          {book.floor && (
            <span className="rounded-full bg-beige px-3.5 py-1.5 text-[13px] font-semibold text-[#6b4d2e]">
              {book.floor}
            </span>
          )}
          {book.shelf && (
            <span className="rounded-full bg-beige px-3.5 py-1.5 text-[13px] font-semibold text-[#6b4d2e]">
              {book.shelf}
            </span>
          )}

          {isJournal ? (
            <>
              <span className="rounded-full bg-beige px-3.5 py-1.5 text-[13px] font-semibold text-[#6b4d2e]">
                Terbit (cek tahun)
              </span>
              <span className="rounded-full bg-beige px-3.5 py-1.5 text-[13px] font-semibold text-[#6b4d2e]">
                Jurnal ilmiah
              </span>
              {book.sinta ? (
                <span className="rounded-full bg-blue-bg px-3.5 py-1.5 text-[13px] font-semibold text-blue-fg">
                  SINTA {book.sinta}
                </span>
              ) : null}
            </>
          ) : (
            <>
              <span className="rounded-full bg-beige px-3.5 py-1.5 text-[13px] font-semibold text-[#6b4d2e]">
                {book.year ? `Terbit ${book.year}` : "Terbit (cek tahun)"}
              </span>
              {book.publisher && (
                <span className="rounded-full bg-beige px-3.5 py-1.5 text-[13px] font-semibold text-[#6b4d2e]">
                  {book.publisher}
                </span>
              )}
            </>
          )}
        </div>

        <section className="mt-5">
          {isJournal && (
            <h3 className="mb-1 text-[16px] font-bold text-ink">Tentang jurnal</h3>
          )}
          <p className="text-[15px] leading-[1.65] text-[#47423e]">
            {book.description}
          </p>
        </section>
      </main>

      <PinjamButton
        book={{
          id: book.id,
          title: book.title,
          author: book.author,
          type: book.type,
          floor: book.floor,
          shelf: book.shelf,
          stock: book.stock,
          available: book.available,
        }}
        coverUrl={coverUrl}
        dateLabel={dateLabel}
        dueLabel={dueLabel}
      />
    </div>
  );
}
