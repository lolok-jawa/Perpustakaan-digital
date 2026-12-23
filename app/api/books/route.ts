import { NextResponse } from "next/server";
import { listBooks } from "@/lib/db";
import type { BookType } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = url.searchParams.get("q") ?? "";
  const typeParam = url.searchParams.get("type");
  const type: BookType | "semua" =
    typeParam === "buku" || typeParam === "jurnal" ? typeParam : "semua";
  const tersedia = url.searchParams.get("tersedia") === "1";
  const yearRaw = Number(url.searchParams.get("tahun") ?? "");
  const year = Number.isFinite(yearRaw) && yearRaw > 0 ? yearRaw : null;
  const limitRaw = Number(url.searchParams.get("limit") ?? "");
  const limit =
    Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, 100) : undefined;

  const items = listBooks({ q, type, tersedia, year, limit });
  return NextResponse.json({ total: items.length, items });
}
