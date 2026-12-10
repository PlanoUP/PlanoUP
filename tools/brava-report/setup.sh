#!/usr/bin/env bash
# Prepara um ambiente novo (sessão nova do Claude) para atualizar o relatório semanal.
# Os scripts usam caminhos fixos em /home/claude/<pasta>; aqui criamos links para as pastas deste repositório.
set -euo pipefail
TOOLS="$(cd "$(dirname "$0")" && pwd)"
BASE="${BRAVA_BASE:-/home/claude}"
mkdir -p "$BASE"
for d in app scripts rev4 sem2 b33 t33 t36 t63 full2 macros; do
  if [ -e "$BASE/$d" ] && [ ! -L "$BASE/$d" ]; then
    echo "AVISO: $BASE/$d já existe e não é link — mantido como está." >&2
  else
    ln -sfn "$TOOLS/$d" "$BASE/$d"
  fi
done
mkdir -p "$TOOLS/app/out"
# dependências: MPXJ (leitura dos .mpp), openpyxl (planilhas), acorn (inventário do bundle)
python3 -c "import mpxj, jpype" 2>/dev/null || pip install --break-system-packages -q mpxj JPype1
python3 -c "import openpyxl" 2>/dev/null || pip install --break-system-packages -q openpyxl
(cd "$TOOLS/app" && [ -d node_modules ] || npm ci --no-audit --no-fund -s)
echo "ok — pastas ligadas em $BASE"
