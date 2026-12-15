// Reusable EAP Padrão (ANX-02-PE-ATI-OP-350) lifecycle template for a
// "Projeto de Parada Programada" — Iniciação → Planejamento (Básico/
// Detalhado) → Execução (Pré-Parada/Parada/Pós-Parada, once per target) →
// Encerramento. buildParadaFromTemplate() in engine.ts clones this against
// whatever targets a specific parada names (process units today, a tank or
// a single combined target tomorrow), so the template itself never mentions
// a real unit or tank.

export interface TemplatePhase {
  id: string;
  code: string;
  title: string;
  order: number;
}

export interface TemplateColumn {
  id: string;
  phaseId: string;
  title: string;
  order: number;
  /** Cloned once per target instead of once per parada (Execução's 3 columns). */
  perTarget: boolean;
}

export interface TemplateItem {
  code: string;
  title: string;
  columnId: string;
  order: number;
}

export interface TemplateMarco {
  code: string;
  /** `{target}` is substituted with the target's own label when perTarget. */
  title: string;
  marcoType: "PVC" | "PORTAO";
  afterColumnId: string;
  perTarget: boolean;
  oQueVerifica: string;
  quemDecide: string;
  como: string;
}

export const TEMPLATE_PHASES: TemplatePhase[] = [
  { id: "iniciacao", code: "1.1", title: "Iniciação", order: 1 },
  { id: "planejamento", code: "1.2", title: "Planejamento", order: 2 },
  { id: "execucao", code: "1.3", title: "Execução", order: 3 },
  { id: "encerramento", code: "1.4", title: "Encerramento", order: 4 },
];

export const TEMPLATE_COLUMNS: TemplateColumn[] = [
  { id: "iniciacao", phaseId: "iniciacao", title: "Início", order: 1, perTarget: false },
  { id: "planejamento-basico", phaseId: "planejamento", title: "Básico", order: 1, perTarget: false },
  { id: "planejamento-detalhado", phaseId: "planejamento", title: "Detalhado", order: 2, perTarget: false },
  { id: "execucao-pre", phaseId: "execucao", title: "Pré-Parada", order: 1, perTarget: true },
  { id: "execucao-parada", phaseId: "execucao", title: "Parada", order: 2, perTarget: true },
  { id: "execucao-pos", phaseId: "execucao", title: "Pós-Parada", order: 3, perTarget: true },
  { id: "encerramento", phaseId: "encerramento", title: "Encerramento", order: 1, perTarget: false },
];

export const TEMPLATE_ITEMS: TemplateItem[] = [
  // Iniciação
  { code: "1.1.1", title: "Nomeação do CPP", columnId: "iniciacao", order: 1 },
  { code: "1.1.2", title: "Termo de Referência do Projeto", columnId: "iniciacao", order: 2 },
  { code: "1.1.3", title: "Ata de Reunião de Abertura da Parada", columnId: "iniciacao", order: 3 },
  { code: "1.1.4", title: "Macrocronograma", columnId: "iniciacao", order: 4 },
  { code: "1.1.5", title: "EAP", columnId: "iniciacao", order: 5 },

  // Planejamento — Básico
  { code: "1.2.1.1", title: "Plano de Gerenciamento do Projeto - Fase Básico", columnId: "planejamento-basico", order: 1 },
  { code: "1.2.1.2", title: "Consulta de Aprendizado no Comitê de Paradas - Paradas Programadas", columnId: "planejamento-basico", order: 2 },
  { code: "1.2.1.3", title: "LUPA - Fase Básico", columnId: "planejamento-basico", order: 3 },
  { code: "1.2.1.4", title: "Memorial Descritivo dos Serviços", columnId: "planejamento-basico", order: 4 },
  { code: "1.2.1.5", title: "Estratégia da Parada e Integração de Malhas", columnId: "planejamento-basico", order: 5 },
  { code: "1.2.1.6", title: "Manual Executivo dos Serviços", columnId: "planejamento-basico", order: 6 },
  { code: "1.2.1.7", title: "Requisições de Materiais - Fase Básico", columnId: "planejamento-basico", order: 7 },
  { code: "1.2.1.8", title: "Requisições de Serviços - Fase Básico", columnId: "planejamento-basico", order: 8 },
  { code: "1.2.1.9", title: "Cronograma Executivo Integrado - Fase Básico", columnId: "planejamento-basico", order: 9 },
  { code: "1.2.1.10", title: "Plano de SMS - Fase Básico", columnId: "planejamento-basico", order: 10 },
  { code: "1.2.1.11", title: "Análise de Risco do Projeto - Fase Básico", columnId: "planejamento-basico", order: 11 },
  { code: "1.2.1.12", title: "Orçamento - Fase Básico", columnId: "planejamento-basico", order: 12 },
  { code: "1.2.1.13", title: "Relatório Técnico Econômico", columnId: "planejamento-basico", order: 13 },
  { code: "1.2.1.14", title: "Registro de Aprendizado no Comitê de Paradas - Paradas Programadas - Fase Básico", columnId: "planejamento-basico", order: 14 },

  // Planejamento — Detalhado
  { code: "1.2.2.1", title: "Plano de Gerenciamento do Projeto - Fase Detalhado", columnId: "planejamento-detalhado", order: 1 },
  { code: "1.2.2.2", title: "Manual Executivo dos Serviços", columnId: "planejamento-detalhado", order: 2 },
  { code: "1.2.2.3", title: "LUPA - Fase Detalhado", columnId: "planejamento-detalhado", order: 3 },
  { code: "1.2.2.4", title: "Requisições de Materiais - Fase Detalhado", columnId: "planejamento-detalhado", order: 4 },
  { code: "1.2.2.5", title: "Requisições de Serviços - Fase Detalhado", columnId: "planejamento-detalhado", order: 5 },
  { code: "1.2.2.6", title: "Plano de Liberação e Retorno Operacional", columnId: "planejamento-detalhado", order: 6 },
  { code: "1.2.2.7", title: "Pré-Fabricações em Canteiro", columnId: "planejamento-detalhado", order: 7 },
  { code: "1.2.2.8", title: "Cronograma Executivo Integrado - Fase Detalhado", columnId: "planejamento-detalhado", order: 8 },
  { code: "1.2.2.9", title: "Histograma da Parada", columnId: "planejamento-detalhado", order: 9 },
  { code: "1.2.2.10", title: "Plano de Mobilização, Desmobilização e Logística", columnId: "planejamento-detalhado", order: 10 },
  { code: "1.2.2.11", title: "Orçamento - Fase Detalhado", columnId: "planejamento-detalhado", order: 11 },
  { code: "1.2.2.12", title: "Plano de Infraestrutura", columnId: "planejamento-detalhado", order: 12 },
  { code: "1.2.2.13", title: "Plano de SMS - Fase Detalhado", columnId: "planejamento-detalhado", order: 13 },
  { code: "1.2.2.14", title: "Material Didático para Treinamento da Equipe de Parada", columnId: "planejamento-detalhado", order: 14 },
  { code: "1.2.2.15", title: "Comunicações Legais", columnId: "planejamento-detalhado", order: 15 },
  { code: "1.2.2.16", title: "Registro de Aprendizado no Comitê de Paradas - Paradas Programadas - Fase Detalhado", columnId: "planejamento-detalhado", order: 16 },

  // Execução — clonados por target
  { code: "1.3.1", title: "Mobilização de Materiais", columnId: "execucao-pre", order: 1 },
  { code: "1.3.2", title: "Tarefas de Pré-Parada", columnId: "execucao-pre", order: 2 },
  { code: "1.3.3", title: "Tarefas de Parada", columnId: "execucao-parada", order: 1 },
  { code: "1.3.4", title: "Operação Assistida", columnId: "execucao-parada", order: 2 },
  { code: "1.3.5", title: "Tarefas de Pós-Parada", columnId: "execucao-pos", order: 1 },
  { code: "1.3.6", title: "Termo de Entrega", columnId: "execucao-pos", order: 2 },
  { code: "1.3.7", title: "Emissão de CEOP parcial", columnId: "execucao-pos", order: 3 },

  // Encerramento
  { code: "1.4.1", title: "Lista de Pendências de Serviços da Parada", columnId: "encerramento", order: 1 },
  { code: "1.4.2", title: "Devolução de Materiais", columnId: "encerramento", order: 2 },
  { code: "1.4.3", title: "Medição e Encerramento de Contratos", columnId: "encerramento", order: 3 },
  { code: "1.4.4", title: "Registro de Aprendizado no Comitê de Paradas - Paradas Programadas - Fase Encerramento", columnId: "encerramento", order: 4 },
  { code: "1.4.5", title: "Workshop de Lições Aprendidas", columnId: "encerramento", order: 5 },
  { code: "1.4.6", title: "Atualização de Registros no SAP", columnId: "encerramento", order: 6 },
  { code: "1.4.7", title: "Comunicado de Entrada de Operação de Projeto - CEOP", columnId: "encerramento", order: 7 },
  { code: "1.4.8", title: "Relatório Final do Projeto", columnId: "encerramento", order: 8 },
];

export const TEMPLATE_MARCOS: TemplateMarco[] = [
  {
    code: "PVC 0",
    title: "Fase Início",
    marcoType: "PVC",
    afterColumnId: "iniciacao",
    perTarget: false,
    oQueVerifica: "Itens da Fase Início concluídos; aprovar início do planejamento",
    quemDecide: "Comitê Revisor Interno (coord. ATI)",
    como: "Revisão dos pacotes da Fase Início",
  },
  {
    code: "P3",
    title: "Fase Básico",
    marcoType: "PORTAO",
    afterColumnId: "planejamento-basico",
    perTarget: false,
    oQueVerifica: "Status dos pacotes da Fase Básico, resultados e metas da fase seguinte",
    quemDecide: "Comitê Revisor — decisão do Portão P3",
    como: "PSD 3 + Relatório Técnico Econômico (aprovação do Básico pelo Gerente Geral do ATI)",
  },
  {
    code: "VD",
    title: "Avanço do Detalhado ({target})",
    marcoType: "PVC",
    afterColumnId: "planejamento-detalhado",
    perTarget: true,
    oQueVerifica: "Avanço do Detalhado da {target}, com foco em requisições de bens e serviços críticos",
    quemDecide: "Comitê Revisor Interno (coord. ATI)",
    como: "Revisão dos pacotes do Detalhado da {target}; recomendação de correções",
  },
  {
    code: "P{gate}",
    title: "Fase Detalhado ({target})",
    marcoType: "PORTAO",
    afterColumnId: "planejamento-detalhado",
    perTarget: true,
    oQueVerifica: "Status de todos os pacotes do Detalhado da {target}; prontidão para executar",
    quemDecide: "Comitê Revisor — decisão do Portão P{gate}",
    como: "PSD - Fase Detalhado {target}",
  },
  {
    code: "PVC {gate}",
    title: "Fase Pré-Parada ({target})",
    marcoType: "PVC",
    afterColumnId: "execucao-pre",
    perTarget: true,
    oQueVerifica: "Tarefas de Pré-Parada da {target} implementadas conforme planejado",
    quemDecide: "Grupo Revisor Interno (coord. ATI)",
    como: "Revisão dos pacotes; ajustes propostos para a Parada da {target}",
  },
  {
    code: "P6",
    title: "Fase Encerramento",
    marcoType: "PORTAO",
    afterColumnId: "encerramento",
    perTarget: false,
    oQueVerifica: "Conclusão formal do Projeto de Parada Programada — gestão do Portão P6",
    quemDecide: "Grupo Revisor Interno (coord. ATI)",
    como: "Pacote de avaliação da Fase Encerramento",
  },
];

export const GLOSSARIO_SIGLAS: { sigla: string; significado: string }[] = [
  { sigla: "ATI", significado: "Ativo (Gerência do Ativo)" },
  { sigla: "CAPEX", significado: "Despesa de capital" },
  { sigla: "CEOP", significado: "Comunicado de Entrada de Operação de Projeto" },
  { sigla: "CPP", significado: "Comitê da Parada Programada" },
  { sigla: "DIB", significado: "Documento Interno BRAVA" },
  { sigla: "EAP", significado: "Estrutura Analítica do Projeto" },
  { sigla: "LUPA", significado: "Lista Unificada de Parada" },
  { sigla: "OPEX", significado: "Despesa operacional" },
  { sigla: "P3 a P6", significado: "Portões de decisão do projeto" },
  { sigla: "PEP", significado: "Elemento do Plano de Estrutura de Projeto (SAP)" },
  { sigla: "PSD", significado: "Pacote de Suporte à Decisão" },
  { sigla: "PVC", significado: "Ponto de Verificação e Controle (revisão interna da fase)" },
  { sigla: "SAP", significado: "Sistema ERP corporativo" },
  { sigla: "SMS", significado: "Segurança, Meio Ambiente e Saúde" },
  { sigla: "TAG", significado: "Transportadora Associada de Gás" },
];
