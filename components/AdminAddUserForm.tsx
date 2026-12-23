"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Loader2, UserPlus } from "lucide-react";
import { addUserAction } from "@/app/actions";
import type { ActionState } from "@/lib/types";

const INITIAL: ActionState = { ok: false, message: "" };

const inputClass =
  "w-full rounded-xl border border-maroon/15 bg-cream/60 px-3.5 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-maroon/50 focus:bg-white";
const labelClass =
  "mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-muted";

export default function AdminAddUserForm() {
  const [state, formAction, pending] = useActionState(addUserAction, INITIAL);

  return (
    <form action={formAction} className="space-y-3.5">
      <div className="grid gap-3.5 sm:grid-cols-2">
        <div>
          <label htmlFor="new-user-username" className={labelClass}>
            Username / NIM
          </label>
          <input
            id="new-user-username"
            name="username"
            required
            minLength={3}
            autoComplete="off"
            placeholder="Contoh: 23101010055"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="new-user-password" className={labelClass}>
            Password
          </label>
          <input
            id="new-user-password"
            name="password"
            required
            minLength={4}
            autoComplete="new-password"
            placeholder="Minimal 4 karakter"
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="new-user-name" className={labelClass}>
            Nama lengkap
          </label>
          <input
            id="new-user-name"
            name="name"
            required
            minLength={2}
            placeholder="Nama mahasiswa"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="new-user-nim" className={labelClass}>
            NIM (opsional)
          </label>
          <input
            id="new-user-nim"
            name="nim"
            placeholder="Ikut username bila kosong"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="new-user-prodi" className={labelClass}>
            Prodi
          </label>
          <input
            id="new-user-prodi"
            name="prodi"
            placeholder="Contoh: Ilmu Perpustakaan"
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="new-user-campus" className={labelClass}>
            Kampus
          </label>
          <input
            id="new-user-campus"
            name="campus"
            placeholder="UIN Sunan Kalijaga Yogyakarta"
            className={inputClass}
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
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-maroon px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-maroon-dark disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <UserPlus className="h-4 w-4" />
        )}
        {pending ? "Menyimpan..." : "Tambah pengguna"}
      </button>
    </form>
  );
}
