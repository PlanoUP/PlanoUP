#!/usr/bin/env bash
# Atualização semanal: MPPs → dados → apresentação (index.html) → painel (public/brava-report).
#
# Uso:  ./build_semana.sh <pasta_com_os_mpps>
# A pasta deve ter os 7 arquivos com estes nomes (renomeie se preciso):
#   TQ-1222_36.mpp TQ-1222_25.mpp TQ-1222_33.mpp TQ-1222_35.mpp TQ-41004.mpp TQ-6313004.mpp MASTER.mpp
# Sem argumento, só remonta a apresentação com os dados que já estão em app/new (ex.: depois de embutir fotos).
set -euo pipefail
TOOLS="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$TOOLS/../.." && pwd)"
BASE="${BRAVA_BASE:-/home/claude}"
[ -L "$BASE/app" ] || "$TOOLS/setup.sh"

if [ $# -ge 1 ]; then
  SRC="$(cd "$1" && pwd)"
  for t in TQ-1222_36 TQ-1222_25 TQ-1222_33 TQ-1222_35 TQ-41004 TQ-6313004; do
    [ -f "$SRC/$t.mpp" ] || { echo "falta $SRC/$t.mpp" >&2; exit 1; }
    cp "$SRC/$t.mpp" "$BASE/full2/$t.mpp"
    python3 "$BASE/scripts/extract_full.py" "$BASE/full2/$t.mpp" "$BASE/full2/$t.json"
    echo "extraído $t"
  done
  if [ -f "$SRC/MASTER.mpp" ]; then
    cp "$SRC/MASTER.mpp" "$BASE/full2/MASTER.mpp"
    python3 "$BASE/scripts/dump_mpp.py" "$BASE/full2/MASTER.mpp" "$BASE/full2/MASTER.json"
    echo "extraído MASTER"
  fi
  python3 "$BASE/scripts/build_data2.py"
  python3 "$BASE/scripts/build_scurve.py"
fi

cd "$BASE/app"
cat bte_head.js bte_sheet_v2.js bte_mid.js bte_fotos.js bte_pdf.js bte_tail_v2.js > bte_report.js
node inject.mjs out/index.html
mkdir -p "$REPO/public/brava-report"
cp out/index.html "$REPO/public/brava-report/index.html"
echo "pronto: $REPO/public/brava-report/index.html (commit + push para publicar no Shutdown Control)"
