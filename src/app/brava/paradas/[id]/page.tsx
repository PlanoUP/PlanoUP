import PageHeader from "@/components/brava/PageHeader";
import ParadaFlowDiagram from "@/components/brava/paradas/ParadaFlowDiagram";

export default function ParadaDetailPage({ params }: { params: { id: string } }) {
  return (
    <>
      <PageHeader crumbs={[{ label: "Paradas", href: "/brava/paradas" }, { label: "Ciclo de Vida" }]} title="Ciclo de Vida da Parada" />
      <div className="px-5 py-8 sm:px-8 sm:py-10">
        <ParadaFlowDiagram paradaId={params.id} />
      </div>
    </>
  );
}
