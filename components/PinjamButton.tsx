"use client";

import { useActionState, useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { borrowAction } from "@/app/actions";
import type { ActionState } from "@/lib/types";
import { cn } from "@/lib/format";

const INITIAL: ActionState = { ok: false, message: "" };

export interface PinjamBook {
  id: number;
  title: string;
  author: string;
  type: "buku" | "jurnal";
  floor: string;
  shelf: string;
  stock: number;
  available: number;
}

export default function PinjamButton({
  book,
  coverUrl,
  dateLabel,
  dueLabel,
}: {
  book: PinjamBook;
  coverUrl: string | null;
  dateLabel: string;
  dueLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(borrowAction, INITIAL);
  const canBorrow = book.available > 1;

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <div className="fixed bottom-0 left-1/2 z-40 w-full max-w-[440px] -translate-x-1/2 bg-gradient-to-t from-cream via-cream/95 to-transparent px-5 pb-7 pt-5">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="h-[52px] w-full rounded-2xl bg-maroon text-[16px] font-semibold text-white shadow-[0_12px_22px_-14px_rgba(158,43,37,0.9)] transition-colors hover:bg-maroon-dark active:scale-[0.99]"
        >
          Pinjam
        </button>
      </div>

      {open && (
        <div
          className="animate-fade-in fixed inset-0 z-[80] flex items-end justify-center bg-black/45"
          onClick={() => {
            if (!pending) setOpen(false);
          }}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Konfirmasi peminjaman"
            onClick={(event) => event.stopPropagation()}
            className="animate-sheet-up max-h-[90vh] w-full max-w-[440px] overflow-y-auto rounded-t-[28px] bg-white px-5 pb-8 pt-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[22px] font-bold tracking-tight text-ink">Pinjam</h2>
              <button
                type="button"
                aria-label="Tutup"
                disabled={pending}
                onClick={() => setOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-cream text-ink active:scale-95 disabled:opacity-50"
              >
                <X className="h-[18px] w-[18px]" strokeWidth={2.2} />
              </button>
            </div>

            <div className="mt-4 flex gap-4">
              <div className="w-[72px] shrink-0">
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[10px] bg-beige">
                  {coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={coverUrl}
                      alt={`Sampul ${book.title}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-maroon to-maroon-dark p-1.5 text-center text-[8px] font-bold leading-tight text-white">
                      {book.title}
                    </div>
                  )}
                </div>
              </div>
              <div className="min-w-0 flex-1 pt-0.5">
                <h3 className="line-clamp-2 text-[16px] font-bold leading-snug text-ink">
                  {book.title}
                </h3>
                <p className="mt-2 text-[13px] text-muted">
                  Stok {book.available}/{book.stock}
                </p>
                <p className="text-[13px] text-ink/75">
                  {book.floor} · {book.shelf}
                </p>
              </div>
            </div>

            <div className="mt-2 rounded-2xl bg-[#fdf6ec] p-4">
              <p className="text-[15px] font-semibold text-ink">
                Pinjam hari ini · {dateLabel}
              </p>
              <p className="mt-1 text-[16px] font-bold text-maroon">
                Ambil buku sebelum pukul 17.00
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#6e655e]">
                Kembalikan paling lambat {dueLabel} (5 hari).
                <br />
                Denda telat Rp 1.000/hari.
              </p>
            </div>

            {state.message && !state.ok && (
              <p
                role="alert"
                className="mt-3 rounded-xl bg-maroon-soft px-4 py-2.5 text-[13px] font-medium text-maroon-dark"
              >
                {state.message}
              </p>
            )}

            {!canBorrow && (
              <p className="mt-3 rounded-xl bg-maroon-soft px-4 py-2.5 text-[13px] font-medium text-maroon-dark">
                {book.available === 1
                  ? "Stok tersisa 1 eksemplar dan disimpan untuk perpustakaan. Koleksi ini tidak dapat dipinjam."
                  : "Stok sedang habis atau semua eksemplar sedang dipinjam."}
              </p>
            )}

            <form action={formAction} className="mt-6">
              <input type="hidden" name="bookId" value={book.id} />
              <button
                type="submit"
                disabled={pending || !canBorrow}
                className={cn(
                  "flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-maroon text-[16px] font-semibold text-white transition-colors hover:bg-maroon-dark active:scale-[0.99]",
                  "disabled:cursor-not-allowed disabled:opacity-55",
                )}
              >
                {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                {pending ? "Memproses..." : "Pinjam"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
