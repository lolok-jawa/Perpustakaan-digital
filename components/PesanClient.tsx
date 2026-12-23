"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { cancelLoanAction, reportLoanAction } from "@/app/actions";
import { cn } from "@/lib/format";

export type PillTone = "amber" | "pink" | "green" | "red" | "blue";

export interface PesanItem {
  id: string;
  loanId: number;
  bookTitle: string;
  pills: Array<{ label: string; tone: PillTone }>;
  heading: string;
  body: string;
  action?: "cancel" | "report";
}

type ModalState =
  | { type: "cancel"; loanId: number; title: string }
  | { type: "report"; loanId: number; title: string; kind: "rusak" | "hilang" }
  | null;

const TONE: Record<PillTone, string> = {
  amber: "bg-amber-bg text-amber-fg",
  pink: "bg-maroon-pill text-maroon",
  red: "bg-maroon-pill text-maroon",
  green: "bg-green-bg text-green-fg",
  blue: "bg-blue-bg text-blue-fg",
};

function ModalSubmit({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-maroon text-[15px] font-semibold text-white transition-colors hover:bg-maroon-dark disabled:opacity-65"
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {pending ? pendingLabel : label}
    </button>
  );
}

export default function PesanClient({ items }: { items: PesanItem[] }) {
  const [modal, setModal] = useState<ModalState>(null);

  return (
    <>
      {items.length === 0 ? (
        <div className="rounded-[20px] bg-white px-6 py-12 text-center">
          <h2 className="text-[17px] font-bold text-ink">Belum ada pesan</h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
            Pemberitahuan peminjaman dan pengembalian akan muncul di halaman ini.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {items.map((item) => (
            <article
              key={item.id}
              className="rounded-[20px] bg-white p-4 shadow-[0_8px_20px_-18px_rgba(60,40,20,0.45)]"
            >
              <div className="flex flex-wrap gap-2">
                {item.pills.map((pill) => (
                  <span
                    key={pill.label}
                    className={cn(
                      "inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold leading-none",
                      TONE[pill.tone],
                    )}
                  >
                    {pill.label}
                  </span>
                ))}
              </div>

              <h3 className="mt-2.5 text-[16px] font-bold leading-snug text-ink">
                {item.heading}
              </h3>
              <p className="mt-1.5 text-[13px] leading-[1.55] text-muted">
                {item.body}
              </p>

              {item.action === "cancel" && (
                <button
                  type="button"
                  onClick={() =>
                    setModal({
                      type: "cancel",
                      loanId: item.loanId,
                      title: item.bookTitle,
                    })
                  }
                  className="mt-3.5 h-[42px] w-full rounded-xl bg-maroon-soft text-[14px] font-semibold text-maroon transition-colors hover:bg-maroon-pill active:scale-[0.99]"
                >
                  Batalkan pinjam
                </button>
              )}

              {item.action === "report" && (
                <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      setModal({
                        type: "report",
                        loanId: item.loanId,
                        title: item.bookTitle,
                        kind: "rusak",
                      })
                    }
                    className="h-[42px] rounded-xl bg-maroon-soft text-[14px] font-semibold text-maroon transition-colors hover:bg-maroon-pill active:scale-[0.99]"
                  >
                    Buku rusak
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setModal({
                        type: "report",
                        loanId: item.loanId,
                        title: item.bookTitle,
                        kind: "hilang",
                      })
                    }
                    className="h-[42px] rounded-xl bg-maroon-soft text-[14px] font-semibold text-maroon transition-colors hover:bg-maroon-pill active:scale-[0.99]"
                  >
                    Buku hilang
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {modal?.type === "cancel" && (
        <div
          className="animate-fade-in fixed inset-0 z-[90] flex items-center justify-center bg-black/45 px-6"
          onClick={() => setModal(null)}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Konfirmasi pembatalan"
            onClick={(event) => event.stopPropagation()}
            className="animate-pop-in w-full max-w-[360px] rounded-[24px] bg-white p-5 shadow-[0_24px_50px_-20px_rgba(0,0,0,0.5)]"
          >
            <span className="inline-flex rounded-full bg-maroon-pill px-3 py-1 text-[11px] font-semibold text-maroon">
              Konfirmasi
            </span>
            <h2 className="mt-3 text-[18px] font-bold leading-snug text-ink">
              Batalkan pinjaman ini?
            </h2>
            <p className="mt-1 text-[13px] text-muted">{modal.title}</p>

            <div className="mt-5 space-y-2.5">
              <form action={cancelLoanAction}>
                <input type="hidden" name="loanId" value={modal.loanId} />
                <ModalSubmit label="Ya, batalkan" pendingLabel="Membatalkan..." />
              </form>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="h-[46px] w-full rounded-xl bg-beige text-[15px] font-semibold text-ink transition-colors hover:bg-beige-dark"
              >
                Tidak jadi
              </button>
            </div>
          </div>
        </div>
      )}

      {modal?.type === "report" && (
        <div
          className="animate-fade-in fixed inset-0 z-[90] flex items-center justify-center bg-black/45 px-6"
          onClick={() => setModal(null)}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Konfirmasi laporan buku"
            onClick={(event) => event.stopPropagation()}
            className="animate-pop-in w-full max-w-[360px] rounded-[24px] bg-white p-5 shadow-[0_24px_50px_-20px_rgba(0,0,0,0.5)]"
          >
            <span className="inline-flex rounded-full bg-maroon-pill px-3 py-1 text-[11px] font-semibold text-maroon">
              Konfirmasi
            </span>
            <h2 className="mt-3 text-[18px] font-bold leading-snug text-ink">
              {modal.kind === "rusak"
                ? "Apakah buku benar-benar rusak?"
                : "Apakah buku benar-benar hilang?"}
            </h2>
            <p className="mt-1 text-[13px] text-muted">{modal.title}</p>
            <p className="mt-2.5 rounded-xl bg-cream px-3.5 py-3 text-[13px] leading-relaxed text-[#5e5650]">
              {modal.kind === "rusak"
                ? "Kerusakan akan dikenai biaya perbaikan Rp 25.000–100.000 sesuai tingkat kerusakan."
                : "Buku hilang wajib diganti dengan buku yang sama atau membayar Rp 100.000."}
            </p>

            <div className="mt-5 space-y-2.5">
              <form action={reportLoanAction}>
                <input type="hidden" name="loanId" value={modal.loanId} />
                <input type="hidden" name="kind" value={modal.kind} />
                <ModalSubmit label="Ya, laporkan" pendingLabel="Mengirim laporan..." />
              </form>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="h-[46px] w-full rounded-xl bg-beige text-[15px] font-semibold text-ink transition-colors hover:bg-beige-dark"
              >
                Tidak jadi
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
