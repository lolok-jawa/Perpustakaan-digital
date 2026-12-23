"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ImagePlus, Loader2, Pencil, X } from "lucide-react";
import { adminUpdateBookAction } from "@/app/actions";
import type { ActionState } from "@/lib/types";

const INITIAL: ActionState = { ok: false, message: "" };

const inputClass =
  "w-full rounded-xl border border-maroon/15 bg-cream/60 px-3.5 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-maroon/50 focus:bg-white";
const labelClass =
  "mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-muted";

export interface EditableBook {
  id: number;
  title: string;
  author: string;
  publisher: string;
  year: number;
  type: "buku" | "jurnal";
  description: string;
  floor: string;
  shelf: string;
  stock: number;
  sinta: number | null;
  coverUrl: string | null;
}

export default function AdminEditBookButton({
  book,
  minStock,
}: {
  book: EditableBook;
  minStock: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<string | null>(book.coverUrl);
  const [state, formAction, pending] = useActionState(
    adminUpdateBookAction,
    INITIAL,
  );

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (state.ok) {
      setOpen(false);
      router.refresh();
    }
  }, [state, router]);

  function openModal() {
    setPreview(book.coverUrl);
    setOpen(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        aria-label={`Edit ${book.title}`}
        title="Edit koleksi"
        className="flex h-9 w-9 items-center justify-center rounded-xl border border-line text-muted transition-colors hover:border-maroon hover:bg-maroon-soft hover:text-maroon"
      >
        <Pencil className="h-4 w-4" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 px-4 py-6"
          onClick={() => {
            if (!pending) setOpen(false);
          }}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Edit koleksi"
            onClick={(event) => event.stopPropagation()}
            className="max-h-full w-full max-w-[620px] overflow-y-auto rounded-[24px] bg-white p-5 shadow-[0_24px_50px_-20px_rgba(0,0,0,0.5)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[18px] font-bold text-ink">Edit koleksi</h2>
                <p className="text-xs text-muted">
                  Ubah data buku/jurnal, tag lokasi, stok, dan sampul.
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup"
                disabled={pending}
                onClick={() => setOpen(false)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cream text-ink active:scale-95 disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form action={formAction} className="mt-4 space-y-4">
              <input type="hidden" name="bookId" value={book.id} />

              <div className="grid gap-4 sm:grid-cols-[120px_minmax(0,1fr)]">
                <div>
                  <span className={labelClass}>Sampul</span>
                  <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl border border-line bg-beige">
                    {preview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={preview}
                        alt={`Sampul ${book.title}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-muted">
                        <ImagePlus className="h-6 w-6" />
                      </div>
                    )}
                  </div>
                  <label className="mt-2 flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-maroon/35 px-2 py-2 text-[11px] font-semibold text-maroon transition-colors hover:bg-maroon-soft/40">
                    <ImagePlus className="h-3.5 w-3.5" />
                    Pilih gambar
                    <input
                      type="file"
                      name="coverFile"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      className="sr-only"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) setPreview(URL.createObjectURL(file));
                      }}
                    />
                  </label>
                  {book.coverUrl && (
                    <label className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted">
                      <input type="checkbox" name="removeCover" value="1" className="accent-maroon" />
                      Pakai sampul default
                    </label>
                  )}
                  <p className="mt-1 text-[10px] leading-snug text-muted">
                    JPG/PNG/WebP/AVIF, maks 5 MB. Kosongkan untuk tetap.
                  </p>
                </div>

                <div className="space-y-3.5">
                  <div>
                    <label htmlFor={`edit-book-title-${book.id}`} className={labelClass}>
                      Judul
                    </label>
                    <input
                      id={`edit-book-title-${book.id}`}
                      name="title"
                      required
                      minLength={2}
                      defaultValue={book.title}
                      className={inputClass}
                    />
                  </div>
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div>
                      <label htmlFor={`edit-book-author-${book.id}`} className={labelClass}>
                        Penulis / pengarang
                      </label>
                      <input
                        id={`edit-book-author-${book.id}`}
                        name="author"
                        required
                        minLength={2}
                        defaultValue={book.author}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor={`edit-book-publisher-${book.id}`} className={labelClass}>
                        Penerbit
                      </label>
                      <input
                        id={`edit-book-publisher-${book.id}`}
                        name="publisher"
                        defaultValue={book.publisher}
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-4">
                <div>
                  <label htmlFor={`edit-book-type-${book.id}`} className={labelClass}>
                    Jenis (tag)
                  </label>
                  <select
                    id={`edit-book-type-${book.id}`}
                    name="type"
                    defaultValue={book.type}
                    className={inputClass}
                  >
                    <option value="buku">Buku</option>
                    <option value="jurnal">Jurnal</option>
                  </select>
                </div>
                <div>
                  <label htmlFor={`edit-book-year-${book.id}`} className={labelClass}>
                    Tahun terbit
                  </label>
                  <input
                    id={`edit-book-year-${book.id}`}
                    name="year"
                    type="number"
                    min={0}
                    max={2100}
                    defaultValue={book.year}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor={`edit-book-stock-${book.id}`} className={labelClass}>
                    Stok
                  </label>
                  <input
                    id={`edit-book-stock-${book.id}`}
                    name="stock"
                    type="number"
                    min={minStock}
                    defaultValue={book.stock}
                    required
                    className={inputClass}
                  />
                  <p className="mt-1 text-[10px] leading-snug text-muted">
                    Minimal {minStock} (pinjaman aktif + 1 cadangan perpustakaan).
                  </p>
                </div>
                <div>
                  <label htmlFor={`edit-book-sinta-${book.id}`} className={labelClass}>
                    SINTA (jurnal)
                  </label>
                  <input
                    id={`edit-book-sinta-${book.id}`}
                    name="sinta"
                    type="number"
                    min={0}
                    max={6}
                    defaultValue={book.sinta ?? ""}
                    placeholder="—"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor={`edit-book-floor-${book.id}`} className={labelClass}>
                    Lantai (tag)
                  </label>
                  <input
                    id={`edit-book-floor-${book.id}`}
                    name="floor"
                    defaultValue={book.floor}
                    placeholder="Lantai 2"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor={`edit-book-shelf-${book.id}`} className={labelClass}>
                    Rak (tag)
                  </label>
                  <input
                    id={`edit-book-shelf-${book.id}`}
                    name="shelf"
                    defaultValue={book.shelf}
                    placeholder="Rak B-11"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor={`edit-book-desc-${book.id}`} className={labelClass}>
                  Deskripsi / abstrak
                </label>
                <textarea
                  id={`edit-book-desc-${book.id}`}
                  name="description"
                  rows={3}
                  defaultValue={book.description}
                  className={`${inputClass} resize-y`}
                />
              </div>

              {state.message && !state.ok && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-maroon/25 bg-maroon-soft px-3.5 py-3 text-sm text-maroon"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{state.message}</span>
                </div>
              )}

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => setOpen(false)}
                  className="h-10 flex-1 rounded-xl bg-beige text-sm font-semibold text-ink transition-colors hover:bg-beige-dark disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={pending}
                  className="flex h-10 flex-[1.4] items-center justify-center gap-2 rounded-xl bg-maroon text-sm font-bold text-white transition-colors hover:bg-maroon-dark disabled:opacity-60"
                >
                  {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                  {pending ? "Menyimpan..." : "Simpan perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
