"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import BackButton from "./BackButton";
import { FilterGlyph } from "./icons";

type FilterType = "semua" | "buku" | "jurnal";

export interface PencarianFilters {
  q: string;
  type: FilterType;
  tersedia: boolean;
  year: number | null;
}

export default function PencarianClient({
  q,
  type,
  tersedia,
  year,
  years,
  openFilter,
}: PencarianFilters & { years: number[]; openFilter: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState(q);
  const [sheetOpen, setSheetOpen] = useState(openFilter);
  const [draftType, setDraftType] = useState<FilterType>(type);
  const [draftTersedia, setDraftTersedia] = useState(tersedia);
  const [draftYear, setDraftYear] = useState<number | null>(year);

  useEffect(() => {
    setQuery(q);
  }, [q]);

  useEffect(() => {
    document.body.style.overflow = sheetOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [sheetOpen]);

  function buildUrl(next: PencarianFilters): string {
    const params = new URLSearchParams();
    if (next.q.trim()) params.set("q", next.q.trim());
    if (next.type !== "semua") params.set("type", next.type);
    if (next.tersedia) params.set("tersedia", "1");
    if (next.year) params.set("tahun", String(next.year));
    const qs = params.toString();
    return qs ? `/pencarian?${qs}` : "/pencarian";
  }

  function submitSearch() {
    router.push(
      buildUrl({ q: query, type, tersedia, year }),
    );
  }

  function openSheet() {
    setDraftType(type);
    setDraftTersedia(tersedia);
    setDraftYear(year);
    setSheetOpen(true);
  }

  function applyFilter() {
    router.push(
      buildUrl({
        q: query,
        type: draftType,
        tersedia: draftTersedia,
        year: draftType === "jurnal" ? null : draftYear,
      }),
    );
    setSheetOpen(false);
  }

  function resetFilter() {
    setDraftType("semua");
    setDraftTersedia(false);
    setDraftYear(null);
  }

  return (
    <>
      <header className="rounded-b-[30px] bg-maroon px-5 pb-6 pt-10 text-white">
        <div className="flex items-center gap-3">
          <BackButton className="h-9 w-9 bg-white text-maroon" fallbackHref="/" />
          <h1 className="text-[22px] font-semibold tracking-tight">Pencarian</h1>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            submitSearch();
          }}
          className="mt-5 flex items-center gap-3"
        >
          <label className="flex h-[54px] min-w-0 flex-1 items-center gap-3 rounded-2xl bg-white px-4">
            <Search className="h-5 w-5 shrink-0 text-[#8a8580]" strokeWidth={2.2} />
            <input
              type="search"
              name="q"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari judul, penulis, atau topik"
              aria-label="Cari koleksi"
              className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-[#8c8680]"
            />
          </label>
          <button
            type="button"
            onClick={openSheet}
            aria-label="Buka filter pencarian"
            className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-2xl border border-white/40 text-white transition-colors hover:bg-white/10 active:scale-95"
          >
            <FilterGlyph className="h-6 w-6" />
          </button>
        </form>
      </header>

      {sheetOpen && (
        <div
          className="animate-fade-in fixed inset-0 z-[80] flex items-end justify-center bg-black/45"
          onClick={() => setSheetOpen(false)}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filter pencarian"
            onClick={(event) => event.stopPropagation()}
            className="animate-sheet-up max-h-[88vh] w-full max-w-[440px] overflow-y-auto rounded-t-[28px] bg-cream px-5 pb-8 pt-3"
          >
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-[#dccbb8]" />

            <div className="flex items-center justify-between">
              <h2 className="text-[22px] font-bold tracking-tight text-ink">Filter</h2>
              <button
                type="button"
                aria-label="Tutup filter"
                onClick={() => setSheetOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink shadow-sm active:scale-95"
              >
                <X className="h-[18px] w-[18px]" strokeWidth={2.2} />
              </button>
            </div>

            <div className="mt-5">
              <p className="text-[16px] font-semibold text-ink">Jenis koleksi</p>
              <div className="mt-3 flex gap-3">
                {(["buku", "jurnal"] as const).map((value) => {
                  const active = draftType === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setDraftType(active ? "semua" : value)}
                      className={
                        active
                          ? "h-[46px] rounded-full bg-maroon px-7 text-[14px] font-semibold text-white"
                          : "h-[46px] rounded-full border border-[#ead9c4] bg-white px-7 text-[14px] font-semibold text-ink"
                      }
                    >
                      {value === "buku" ? "Buku" : "Jurnal"}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6">
              <p className="text-[16px] font-semibold text-ink">Ketersediaan</p>
              <div className="mt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => setDraftTersedia(false)}
                  className={
                    !draftTersedia
                      ? "h-[46px] rounded-full bg-maroon px-7 text-[14px] font-semibold text-white"
                      : "h-[46px] rounded-full border border-[#ead9c4] bg-white px-7 text-[14px] font-semibold text-ink"
                  }
                >
                  Semua
                </button>
                <button
                  type="button"
                  onClick={() => setDraftTersedia(true)}
                  className={
                    draftTersedia
                      ? "h-[46px] rounded-full bg-maroon px-7 text-[14px] font-semibold text-white"
                      : "h-[46px] rounded-full border border-[#ead9c4] bg-white px-7 text-[14px] font-semibold text-ink"
                  }
                >
                  Tersedia
                </button>
              </div>
            </div>

            <div className="mt-6">
              <label
                htmlFor="filter-year"
                className="text-[16px] font-semibold text-ink"
              >
                Tahun terbit
              </label>
              <div className="relative mt-3">
                <select
                  id="filter-year"
                  value={draftYear ? String(draftYear) : ""}
                  onChange={(event) =>
                    setDraftYear(event.target.value ? Number(event.target.value) : null)
                  }
                  className="h-[52px] w-full appearance-none rounded-2xl border border-line bg-white px-4 text-[15px] text-ink outline-none focus:border-maroon/40"
                >
                  <option value="">Semua tahun</option>
                  {years.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[10px] text-[#8a8078]">
                  ▼
                </span>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-[2fr_3fr] gap-3">
              <button
                type="button"
                onClick={resetFilter}
                className="h-[52px] rounded-2xl border border-maroon/35 bg-white text-[15px] font-semibold text-maroon transition-colors hover:bg-maroon-soft/40"
              >
                Atur ulang
              </button>
              <button
                type="button"
                onClick={applyFilter}
                className="h-[52px] rounded-2xl bg-maroon text-[15px] font-semibold text-white transition-colors hover:bg-maroon-dark"
              >
                Terapkan filter
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
