import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db/client";
import { getParada } from "@/lib/db/paradasRepo";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: { id: string } }) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_NOT_CONFIGURED", message: "Nenhum banco de dados conectado ao projeto ainda." },
      { status: 503 }
    );
  }
  try {
    const parada = await getParada(params.id);
    if (!parada) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    return NextResponse.json({ parada });
  } catch (err) {
    console.error("GET /api/paradas/[id] failed", err);
    return NextResponse.json({ error: "INTERNAL_ERROR", message: "Falha ao carregar a parada." }, { status: 500 });
  }
}
