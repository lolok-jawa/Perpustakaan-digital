"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Plus } from "lucide-react";
import { addBookAction } from "@/app/actions";
import type { ActionState } from "@/lib/types";

const INITIAL: ActionState = { ok: false, message: "" };

const inputClass =
  "w-full rounded-xl border border-maroon/15 bg-cream/60 px-3.5 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-maroon/50 focus:bg-white";
const labelClass =
  "mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-muted";

export default function AdminAddBookForm() {
  const [state, formAction, pending] = useActionState(addBookAction, INITIAL);

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="admin-title" className={labelClass}>
            Judul
          </label>
          <input id="admin-title" name="title" required minLength={2} placeholder="Judul buku atau jurnal" className={inputClass} />
        </div>

        <div>
          <label htmlFor="admin-author" className={labelClass}>
            Penulis
          </label>
          <input id="admin-author" name="author" required minLength={2} placeholder="Nama penulis / institusi" className={inputClass} />
        </div>

        <div>
          <label htmlFor="admin-publisher" className={labelClass}>
            Penerbit
          </label>
          <input id="admin-publisher" name="publisher" placeholder="Contoh: Prenada Media" className={inputClass} />
        </div>

        <div>
          <label htmlFor="admin-type" className={labelClass}>
            Jenis koleksi
          </label>
          <select id="admin-type" name="type" defaultValue="buku" className={inputClass}>
            <option value="buku">Buku</option>
            <option value="jurnal">Jurnal</option>
          </select>
        </div>

        <div>
          <label htmlFor="admin-year" className={labelClass}>
            Tahun terbit (buku)
          </label>
          <input id="admin-year" name="year" type="number" min={0} max={2100} defaultValue={new Date().getFullYear()} className={inputClass} />
        </div>

        <div>
          <label htmlFor="admin-sinta" className={labelClass}>
            Peringkat SINTA (jurnal)
          </label>
          <input id="admin-sinta" name="sinta" type="number" min={0} max={6} placeholder="Contoh: 2" className={inputClass} />
        </div>

        <div>
          <label htmlFor="admin-stock" className={labelClass}>
            Stok eksemplar
          </label>
          <input id="admin-stock" name="stock" type="number" min={0} defaultValue={2} required className={inputClass} />
        </div>

        <div>
          <label htmlFor="admin-floor" className={labelClass}>
            Lantai
          </label>
          <input id="admin-floor" name="floor" defaultValue="Lantai 2" placeholder="Lantai 2" className={inputClass} />
        </div>

        <div>
          <label htmlFor="admin-shelf" className={labelClass}>
            Rak
          </label>
          <input id="admin-shelf" name="shelf" placeholder="Contoh: Rak B-16" className={inputClass} />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="admin-description" className={labelClass}>
            Deskripsi / abstrak
          </label>
          <textarea
            id="admin-description"
            name="description"
            rows={3}
            placeholder="Ringkasan singkat isi koleksi"
            className={`${inputClass} resize-y`}
          />
        </div>
      </div>

      {state.message && (
        <div
          role="status"
          className={
            state.ok
              ? "flex items-start gap-2 rounded-xl border border-green-fg/25 bg-green-bg px-3.5 py-3 text-sm text-green-fg"
              : "flex items-start gap-2 rounded-xl border border-maroon/25 bg-maroon-soft px-3.5 py-3 text-sm text-maroon"
          }
        >
          {state.ok ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{state.message}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-maroon px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-maroon-dark disabled:opacity-60"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
        {pending ? "Menyimpan..." : "Tambah ke koleksi"}
      </button>
    </form>
  );
}
