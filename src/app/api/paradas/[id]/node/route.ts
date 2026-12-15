import { NextResponse } from "next/server";
import { updateParadaNode } from "@/lib/db/paradasRepo";
import { isRequestEditor } from "@/lib/auth/editAuth";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  if (!(await isRequestEditor())) {
    return NextResponse.json(
      { error: "UNAUTHORIZED", message: "Desbloqueie o modo de edição para alterar o status." },
      { status: 401 }
    );
  }
  try {
    const { nodeId, edit } = await request.json();
    if (!nodeId) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
    const parada = await updateParadaNode(params.id, nodeId, edit ?? {}, "Editor");
    if (!parada) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    return NextResponse.json({ parada });
  } catch (err) {
    console.error("PATCH /api/paradas/[id]/node failed", err);
    return NextResponse.json({ error: "INTERNAL_ERROR", message: "Falha ao atualizar o status." }, { status: 500 });
  }
}
