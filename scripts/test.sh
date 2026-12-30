#!/usr/bin/env bash
# test.sh — Ejecuta la suite de pruebas automatizadas con pytest y cobertura.
# Uso: ./scripts/test.sh

set -euo pipefail

echo "============================================"
echo "  IncidentFlow — Ejecucion de pruebas (V&V)"
echo "============================================"

# Detectar comando de Python
if command -v python3 >/dev/null 2>&1; then
  PY_CMD="python3"
elif command -v python >/dev/null 2>&1; then
  PY_CMD="python"
else
  echo "[ERROR] Python no esta instalado o no esta en el PATH." >&2
  exit 1
fi

# Verificar pytest disponible
if ! "${PY_CMD}" -m pytest --version >/dev/null 2>&1; then
  echo "[ERROR] pytest no esta instalado. Instala con: ${PY_CMD} -m pip install -r backend/requirements-dev.txt" >&2
  exit 1
fi

if [[ ! -d "tests" ]]; then
  echo "[ERROR] No existe la carpeta tests/." >&2
  exit 1
fi

echo "[1/2] Ejecutando pruebas con ${PY_CMD} -m pytest..."
PYTHONPATH=backend "${PY_CMD}" -m pytest tests/unit tests/oo tests/integration -v \
  --cov=backend/app/services \
  --cov=backend/app/models \
  --cov-report=term-missing \
  --cov-report=html:docs/evidencias/vv/cobertura \
  --junitxml=docs/evidencias/vv/junit-report.xml

echo "[2/2] Reportes generados en docs/evidencias/vv/"
echo "[OK] Todas las pruebas finalizaron correctamente."
exit 0
