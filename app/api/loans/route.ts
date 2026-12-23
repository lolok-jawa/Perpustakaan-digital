import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createLoan, listLoansForUser } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, message: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }
  const items = listLoansForUser(user.id);
  return NextResponse.json({ total: items.length, items });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, message: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Body harus JSON yang valid." }, { status: 400 });
  }

  const body = payload as Record<string, unknown>;
  const bookId = Number(body.bookId);
  if (!Number.isFinite(bookId) || bookId <= 0) {
    return NextResponse.json({ ok: false, message: "bookId wajib berupa angka." }, { status: 400 });
  }

  const result = createLoan(user.id, bookId);
  return NextResponse.json(result, { status: result.ok ? 201 : 400 });
}
