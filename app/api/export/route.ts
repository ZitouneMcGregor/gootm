import { NextResponse } from "next/server";
import { exportAllData } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const payload = await exportAllData();
  const stamp = new Date().toISOString().slice(0, 10);
  const body = JSON.stringify(payload, null, 2);
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="gootm-export-${stamp}.json"`,
    },
  });
}
