import { NextRequest, NextResponse } from "next/server";
import { searchTickers } from "@/lib/quotes";

export const dynamic = "force-dynamic";

/** GET /api/ticker-search?q=airbus — recherche de symboles Yahoo Finance. */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? "";
  const results = await searchTickers(q);
  return NextResponse.json({ results });
}
