import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db/client";
import { listParadas } from "@/lib/db/paradasRepo";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_NOT_CONFIGURED", message: "Nenhum banco de dados conectado ao projeto ainda." },
      { status: 503 }
    );
  }
  try {
    const paradas = await listParadas();
    return NextResponse.json({ paradas });
  } catch (err) {
    console.error("GET /api/paradas failed", err);
    return NextResponse.json({ error: "INTERNAL_ERROR", message: "Falha ao carregar paradas." }, { status: 500 });
  }
}
