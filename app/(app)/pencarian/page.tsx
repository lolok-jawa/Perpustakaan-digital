import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import BookCover from "@/components/BookCover";
import PencarianClient from "@/components/PencarianClient";
import { requireUser } from "@/lib/auth";
import { listBookYears, listBooks } from "@/lib/db";
import { cn } from "@/lib/format";
import type { BookType } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pencarian",
};

type Search = Record<string, string | string[] | undefined>;

function pick(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

const TAGS: Array<{ value: "semua" | BookType; label: string }> = [
  { value: "semua", label: "Semua" },
  { value: "buku", label: "Buku" },
  { value: "jurnal", label: "Jurnal" },
];

export default async function PencarianPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  await requireUser();
  const sp = await searchParams;

  const q = pick(sp.q).trim();
  const typeRaw = pick(sp.type);
  const type: "semua" | BookType =
    typeRaw === "buku" || typeRaw === "jurnal" ? typeRaw : "semua";
  const tersedia = pick(sp.tersedia) === "1";
  const yearRaw = Number(pick(sp.tahun));
  const year = Number.isFinite(yearRaw) && yearRaw > 0 ? yearRaw : null;
  const openFilter = pick(sp.filter) === "1";

  const years = listBookYears();
  const books = listBooks({ q, type, tersedia, year });

  const tagHref = (nextType: "semua" | BookType): string => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (nextType !== "semua") params.set("type", nextType);
    if (tersedia) params.set("tersedia", "1");
    if (year && nextType !== "jurnal") params.set("tahun", String(year));
    const qs = params.toString();
    return qs ? `/pencarian?${qs}` : "/pencarian";
  };

  return (
    <div className="pb-28">
      <PencarianClient
        q={q}
        type={type}
        tersedia={tersedia}
        year={year}
        years={years}
        openFilter={openFilter}
      />

      <div className="px-5 pt-5">
        <div className="flex flex-wrap gap-2.5">
          {TAGS.map((tag) => {
            const active = type === tag.value;
            return (
              <Link
                key={tag.value}
                href={tagHref(tag.value)}
                className={cn(
                  "inline-flex h-[44px] items-center rounded-[15px] px-5 text-[15px] font-semibold transition-colors",
                  active
                    ? "bg-maroon text-white shadow-[0_8px_16px_-10px_rgba(158,43,37,0.9)]"
                    : "bg-white text-ink shadow-[0_4px_12px_-8px_rgba(60,40,20,0.35)]",
                )}
              >
                {tag.label}
              </Link>
            );
          })}
        </div>

        <div className="mt-5 space-y-3.5">
          {books.length === 0 ? (
            <div className="flex flex-col items-center rounded-[22px] bg-white px-6 py-12 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-maroon-soft text-maroon">
                <SearchX className="h-6 w-6" />
              </span>
              <h2 className="mt-4 text-[17px] font-bold text-ink">
                Koleksi tidak ditemukan
              </h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                Coba kata kunci lain atau longgarkan filter tahun dan ketersediaan.
              </p>
            </div>
          ) : (
            books.map((book) => {
              const isJournal = book.type === "jurnal";
              const available = book.available > 1;
              const oneLeft = book.available === 1;
              return (
                <Link
                  key={book.id}
                  href={`/katalog/${book.id}`}
                  className="flex gap-3.5 rounded-[20px] bg-white p-3 shadow-[0_8px_20px_-16px_rgba(60,40,20,0.4)] transition-transform active:scale-[0.99]"
                >
                  <BookCover
                    book={book}
                    className="w-[88px] shrink-0 self-start rounded-[10px]"
                  />
                  <div className="min-w-0 flex-1 py-0.5">
                    <h3 className="line-clamp-2 text-[16px] font-bold leading-snug text-ink">
                      {book.title}
                    </h3>

                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                          isJournal
                            ? "bg-blue-bg text-blue-fg"
                            : "bg-maroon-soft text-maroon",
                        )}
                      >
                        {isJournal ? "Jurnal" : "Buku"}
                      </span>
                    </div>

                    <p className="mt-1 line-clamp-1 text-[13px] text-muted">
                      {book.author}
                    </p>
                    <p className="mt-1 text-[13px] text-[#4d4742]">
                      {book.floor} · {book.shelf} ·{" "}
                      {isJournal ? "Terbit (cek tahun)" : `Terbit ${book.year}`}
                    </p>
                    <p
                      className={cn(
                        "mt-1.5 text-[13.5px] font-semibold",
                        available ? "text-green-fg" : "text-[#a3332c]",
                      )}
                    >
                      {available
                        ? `Stok ${book.available}/${book.stock}`
                        : oneLeft
                          ? `Stok 1/${book.stock} · tersisa 1, tidak dapat dipinjam`
                          : `Stok 0/${book.stock} · sedang dipinjam`}
                    </p>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
