import { ParadaProject } from "../types";
import { buildParadaFromTemplate } from "../engine";

export const PARADAS_SEED: ParadaProject[] = [
  buildParadaFromTemplate(
    "parada-2027-u270-u260",
    "Paradas Programadas do Refino 2027",
    ["U-270 (QAV)", "U-260 (Diesel)"],
    {
      subtitle: "Unidade U-270 (QAV) e Unidade U-260 (Diesel) · Ativo Industrial de Guamaré",
      docRef: "ANX-01-PE-ATI-OP-350 · Base: Macrocronograma e EAP Padrão (ANX-02-PE-ATI-OP-350)",
    }
  ),
];
