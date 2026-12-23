"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Pencil, X } from "lucide-react";
import { adminUpdateUserAction } from "@/app/actions";
import type { ActionState } from "@/lib/types";

const INITIAL: ActionState = { ok: false, message: "" };

const inputClass =
  "w-full rounded-xl border border-maroon/15 bg-cream/60 px-3.5 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-maroon/50 focus:bg-white";
const labelClass =
  "mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-muted";

export interface EditableUser {
  id: number;
  username: string;
  name: string;
  nim: string;
  prodi: string;
}

export default function AdminEditUserButton({ user }: { user: EditableUser }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(
    adminUpdateUserAction,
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

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Edit pengguna ${user.name}`}
        title="Edit pengguna"
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-maroon/25 bg-white text-maroon transition-colors hover:bg-maroon hover:text-white"
      >
        <Pencil className="h-4 w-4" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 px-4"
          onClick={() => {
            if (!pending) setOpen(false);
          }}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Edit pengguna"
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] w-full max-w-[460px] overflow-y-auto rounded-[24px] bg-white p-5 shadow-[0_24px_50px_-20px_rgba(0,0,0,0.5)]"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[18px] font-bold text-ink">Edit pengguna</h2>
                <p className="text-xs text-muted">
                  Username login: <span className="font-semibold text-ink/80">{user.username}</span>
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup"
                disabled={pending}
                onClick={() => setOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-cream text-ink active:scale-95 disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form action={formAction} className="mt-4 space-y-3.5">
              <input type="hidden" name="userId" value={user.id} />

              <div>
                <label htmlFor={`edit-user-name-${user.id}`} className={labelClass}>
                  Nama lengkap
                </label>
                <input
                  id={`edit-user-name-${user.id}`}
                  name="name"
                  required
                  minLength={2}
                  defaultValue={user.name}
                  className={inputClass}
                />
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor={`edit-user-nim-${user.id}`} className={labelClass}>
                    NIM
                  </label>
                  <input
                    id={`edit-user-nim-${user.id}`}
                    name="nim"
                    required
                    defaultValue={user.nim}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor={`edit-user-prodi-${user.id}`} className={labelClass}>
                    Prodi
                  </label>
                  <input
                    id={`edit-user-prodi-${user.id}`}
                    name="prodi"
                    defaultValue={user.prodi}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor={`edit-user-password-${user.id}`} className={labelClass}>
                  Password baru (opsional)
                </label>
                <input
                  id={`edit-user-password-${user.id}`}
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Kosongkan jika tidak diubah"
                  className={inputClass}
                />
                <p className="mt-1 text-[11px] text-muted">
                  Isi minimal 4 karakter untuk mengganti password. Kosongkan untuk
                  mempertahankan password lama.
                </p>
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
