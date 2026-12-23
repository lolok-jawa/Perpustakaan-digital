"use client";

import { useActionState, useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { payFinesAction, logoutAction } from "@/app/actions";
import type { ActionState } from "@/lib/types";
import { formatRupiah } from "@/lib/format";
import { ChevronRightGlyph } from "./icons";

const INITIAL: ActionState = { ok: false, message: "" };

type Mode = null | "method" | "qris" | "offline";

function qrCell(row: number, col: number, seed: number): boolean {
  const inFinder = (r0: number, c0: number) =>
    row >= r0 && row < r0 + 7 && col >= c0 && col < c0 + 7;
  const finderValue = (r0: number, c0: number): boolean => {
    const r = row - r0;
    const c = col - c0;
    const border = r === 0 || r === 6 || c === 0 || c === 6;
    const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
    return border || center;
  };
  if (inFinder(0, 0)) return finderValue(0, 0);
  if (inFinder(0, 18)) return finderValue(0, 18);
  if (inFinder(18, 0)) return finderValue(18, 0);
  if (row === 6 || col === 6 || row === 18 || col === 18) return false;
  const n = Math.sin(seed + row * 12.9898 + col * 78.233) * 43758.5453;
  return n - Math.floor(n) > 0.52;
}

function QrCodeMock({ value }: { value: string }) {
  let seed = 0;
  for (let i = 0; i < value.length; i++) seed = (seed * 31 + value.charCodeAt(i)) % 100000;
  const cells: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < 25; r++) {
    for (let c = 0; c < 25; c++) {
      if (qrCell(r, c, seed + (r < 8 && c < 8 ? 0 : 0))) cells.push({ r, c });
    }
  }
  return (
    <svg viewBox="0 0 25 25" className="h-full w-full" role="img" aria-label="Kode QR pembayaran">
      <rect width="25" height="25" fill="#ffffff" />
      {cells.map(({ r, c }) => (
        <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#111111" />
      ))}
    </svg>
  );
}

export default function ProfilClient({
  name,
  nim,
  prodi,
  campus,
  totalDenda,
  payableTotal,
  pendingTotal,
  blockedReason,
  dendaDesc,
}: {
  name: string;
  nim: string;
  prodi: string;
  campus: string;
  totalDenda: number;
  payableTotal: number;
  pendingTotal: number;
  blockedReason: string | null;
  dendaDesc: string;
}) {
  const [state, formAction, pending] = useActionState(payFinesAction, INITIAL);
  const [mode, setMode] = useState<Mode>(null);
  const hasFine = totalDenda > 0;
  const canPay = payableTotal > 0 && !blockedReason;

  useEffect(() => {
    if (state.ok) setMode(null);
  }, [state.ok]);

  useEffect(() => {
    document.body.style.overflow = mode ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mode]);

  const rows = [
    { label: "Nama", value: name },
    { label: "NIM", value: nim || "[NIM]" },
    { label: "Prodi", value: prodi },
    { label: "Kampus", value: campus },
  ];

  return (
    <div className="pb-28">
      <header className="rounded-b-[30px] bg-maroon px-5 pb-9 pt-10 text-white">
        <h1 className="text-[26px] font-bold tracking-tight">Profil</h1>
        <div className="mt-4 flex justify-center">
          <span className="flex h-[92px] w-[92px] items-center justify-center rounded-full border border-white/50 bg-white/10">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-11 w-11 text-white"
              aria-hidden
            >
              <circle cx="12" cy="8" r="4" />
              <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
            </svg>
          </span>
        </div>
      </header>

      <div className="space-y-4 px-5 pt-5">
        {state.message && (
          <p
            role="status"
            className={
              state.ok
                ? "rounded-2xl bg-green-bg px-4 py-3 text-[13px] font-medium text-green-fg"
                : "rounded-2xl bg-maroon-soft px-4 py-3 text-[13px] font-medium text-maroon-dark"
            }
          >
            {state.message}
          </p>
        )}

        <section className="rounded-[20px] bg-white px-4 py-1.5 shadow-[0_8px_20px_-18px_rgba(60,40,20,0.45)]">
          <dl>
            {rows.map((row, index) => (
              <div
                key={row.label}
                className={
                  index === 0
                    ? "flex items-start justify-between gap-4 py-3"
                    : "flex items-start justify-between gap-4 border-t border-line py-3"
                }
              >
                <dt className="shrink-0 text-[14px] text-muted">{row.label}</dt>
                <dd className="text-right text-[14px] font-semibold leading-snug text-ink">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="rounded-[20px] bg-white p-5 shadow-[0_8px_20px_-18px_rgba(60,40,20,0.45)]">
          <p className="text-[15px] font-semibold text-ink">Total Denda</p>
          <p
            className={
              hasFine
                ? "mt-1 text-[34px] font-bold leading-tight text-maroon"
                : "mt-1 text-[34px] font-bold leading-tight text-ink"
            }
          >
            {formatRupiah(totalDenda)}
          </p>
          {hasFine && dendaDesc && (
            <p className="mt-1 text-[13px] leading-relaxed text-muted">{dendaDesc}</p>
          )}
          {pendingTotal > 0 && (
            <p className="mt-2.5 rounded-xl bg-amber-bg px-3.5 py-2.5 text-[12px] font-medium leading-relaxed text-amber-fg">
              {formatRupiah(pendingTotal)} pembayaran denda sedang menunggu
              verifikasi petugas.
            </p>
          )}
          {blockedReason && (
            <p className="mt-2.5 rounded-xl bg-maroon-soft px-3.5 py-2.5 text-[12px] font-medium leading-relaxed text-maroon-dark">
              {blockedReason}
            </p>
          )}
          {canPay && (
            <button
              type="button"
              onClick={() => setMode("method")}
              className="mt-3.5 h-[48px] w-full rounded-xl bg-maroon text-[15px] font-semibold text-white transition-colors hover:bg-maroon-dark active:scale-[0.99]"
            >
              Bayar Denda
            </button>
          )}
        </section>

        <section className="space-y-2 rounded-[20px] bg-white p-5 text-[14px] shadow-[0_8px_20px_-18px_rgba(60,40,20,0.45)]">
          <div>
            <p className="font-semibold text-ink">Telat (lewat 5 hari pinjam)</p>
            <p className="text-muted">Rp 1.000 per hari untuk setiap buku</p>
          </div>
          <div>
            <p className="font-semibold text-ink">Buku hilang</p>
            <p className="text-muted">Ganti buku yang sama atau bayar Rp 100.000</p>
          </div>
          <div>
            <p className="font-semibold text-ink">Buku rusak</p>
            <p className="text-muted">Rp 25.000 - 100.000 sesuai tingkat kerusakan</p>
          </div>
        </section>

        <form action={logoutAction}>
          <button
            type="submit"
            className="h-[50px] w-full rounded-2xl border border-maroon/35 bg-white text-[15px] font-semibold text-maroon transition-colors hover:bg-maroon-soft/40 active:scale-[0.99]"
          >
            Keluar
          </button>
        </form>
      </div>

      {/* Sheet: pilih pembayaran */}
      {mode === "method" && (
        <div
          className="animate-fade-in fixed inset-0 z-[85] flex items-end justify-center bg-black/45"
          onClick={() => setMode(null)}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Pilih pembayaran"
            onClick={(event) => event.stopPropagation()}
            className="animate-sheet-up w-full max-w-[440px] rounded-t-[28px] bg-white px-5 pb-8 pt-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[20px] font-bold tracking-tight text-ink">
                Pilih pembayaran
              </h2>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setMode(null)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-cream text-ink active:scale-95"
              >
                <X className="h-[18px] w-[18px]" strokeWidth={2.2} />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <button
                type="button"
                onClick={() => setMode("qris")}
                className="flex w-full items-center justify-between gap-3 rounded-2xl bg-[#fdf6ec] p-4 text-left transition-colors hover:bg-beige"
              >
                <span>
                  <span className="block text-[16px] font-semibold text-ink">
                    Bayar online
                  </span>
                  <span className="mt-0.5 block text-[13px] text-muted">
                    Scan QRIS dari m-banking atau e-wallet
                  </span>
                </span>
                <ChevronRightGlyph className="h-5 w-5 shrink-0 text-maroon" />
              </button>

              <button
                type="button"
                onClick={() => setMode("offline")}
                className="flex w-full items-center justify-between gap-3 rounded-2xl bg-[#fdf6ec] p-4 text-left transition-colors hover:bg-beige"
              >
                <span>
                  <span className="block text-[16px] font-semibold text-ink">
                    Bayar offline
                  </span>
                  <span className="mt-0.5 block text-[13px] text-muted">
                    Bayar langsung ke petugas perpustakaan
                  </span>
                </span>
                <ChevronRightGlyph className="h-5 w-5 shrink-0 text-maroon" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sheet: QRIS */}
      {mode === "qris" && (
        <div
          className="animate-fade-in fixed inset-0 z-[85] flex items-end justify-center bg-black/45"
          onClick={() => {
            if (!pending) setMode(null);
          }}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Bayar online"
            onClick={(event) => event.stopPropagation()}
            className="animate-sheet-up max-h-[92vh] w-full max-w-[440px] overflow-y-auto rounded-t-[28px] bg-white px-5 pb-8 pt-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[20px] font-bold tracking-tight text-ink">
                Bayar online
              </h2>
              <button
                type="button"
                aria-label="Tutup"
                disabled={pending}
                onClick={() => setMode(null)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-cream text-ink active:scale-95 disabled:opacity-50"
              >
                <X className="h-[18px] w-[18px]" strokeWidth={2.2} />
              </button>
            </div>

            <p className="mt-3 text-center text-[19px] font-bold text-maroon">
              Total {formatRupiah(payableTotal)}
            </p>
            <div className="mx-auto mt-4 h-[230px] w-[230px] border border-[#9c948c] bg-white p-3">
              <QrCodeMock value={`PERPUS-UIN-SUKA-${nim}-${payableTotal}`} />
            </div>
            <p className="mt-3 text-center text-[12px] text-muted">
              Scan QRIS di atas, lalu tekan tombol setelah pembayaran selesai.
            </p>

            {state.message && !state.ok && (
              <p
                role="alert"
                className="mt-3 rounded-xl bg-maroon-soft px-4 py-2.5 text-[13px] font-medium text-maroon-dark"
              >
                {state.message}
              </p>
            )}

            <form action={formAction} className="mt-7">
              <input type="hidden" name="method" value="qris" />
              <button
                type="submit"
                disabled={pending}
                className="flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-maroon text-[16px] font-semibold text-white transition-colors hover:bg-maroon-dark disabled:opacity-65"
              >
                {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                {pending ? "Memverifikasi..." : "Saya sudah bayar"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Sheet: offline */}
      {mode === "offline" && (
        <div
          className="animate-fade-in fixed inset-0 z-[85] flex items-end justify-center bg-black/45"
          onClick={() => {
            if (!pending) setMode(null);
          }}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Bayar ke petugas"
            onClick={(event) => event.stopPropagation()}
            className="animate-sheet-up w-full max-w-[440px] rounded-t-[28px] bg-white px-5 pb-8 pt-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[20px] font-bold tracking-tight text-ink">
                Bayar ke petugas
              </h2>
              <button
                type="button"
                aria-label="Tutup"
                disabled={pending}
                onClick={() => setMode(null)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-cream text-ink active:scale-95 disabled:opacity-50"
              >
                <X className="h-[18px] w-[18px]" strokeWidth={2.2} />
              </button>
            </div>

            <p className="mt-3 text-center text-[19px] font-bold text-maroon">
              Total {formatRupiah(payableTotal)}
            </p>
            <p className="mx-auto mt-3 max-w-[320px] text-center text-[14px] leading-relaxed text-muted">
              Datang ke meja petugas perpustakaan dan sebutkan nama serta NIM Anda.
              Status denda lunas setelah petugas memverifikasi pembayaran.
            </p>

            {state.message && !state.ok && (
              <p
                role="alert"
                className="mt-3 rounded-xl bg-maroon-soft px-4 py-2.5 text-[13px] font-medium text-maroon-dark"
              >
                {state.message}
              </p>
            )}

            <form action={formAction} className="mt-8">
              <input type="hidden" name="method" value="offline" />
              <button
                type="submit"
                disabled={pending}
                className="flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-maroon text-[16px] font-semibold text-white transition-colors hover:bg-maroon-dark disabled:opacity-65"
              >
                {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                {pending ? "Memproses..." : "Sudah dibayar"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
