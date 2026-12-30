#!/usr/bin/env bash
# setup.sh — Preparacion del ambiente local de IncidentFlow.
# Uso: ./scripts/setup.sh

set -euo pipefail

echo "============================================"
echo "  IncidentFlow — Preparacion del ambiente"
echo "============================================"

# 1. Verificar Docker
if ! command -v docker >/dev/null 2>&1; then
  echo "[ERROR] Docker no esta instalado o no esta en el PATH." >&2
  exit 1
fi
echo "[OK] Docker detectado: $(docker --version)"

# 2. Verificar Docker Compose
if ! docker compose version >/dev/null 2>&1; then
  echo "[ERROR] Docker Compose (plugin v2) no esta disponible." >&2
  exit 1
fi
echo "[OK] Docker Compose detectado: $(docker compose version --short)"

# 3. Verificar Python (opcional para pruebas locales)
if command -v python3 >/dev/null 2>&1; then
  echo "[OK] Python3 detectado: $(python3 --version)"
elif command -v python >/dev/null 2>&1; then
  echo "[OK] Python detectado: $(python --version)"
else
  echo "[AVISO] Python no encontrado localmente (necesario solo para correr pytest fuera de Docker)."
fi

# 4. Crear archivos .env desde plantillas si no existen
for env_name in dev test prod; do
  target=".env.${env_name}"
  template=".env.${env_name}.example"
  if [[ -f "${target}" ]]; then
    echo "[OK] ${target} ya existe (no se sobrescribe)."
  elif [[ -f "${template}" ]]; then
    cp "${template}" "${target}"
    echo "[CREADO] ${target} a partir de ${template}. Recuerda ajustar tus credenciales locales."
  else
    echo "[ERROR] No se encontro la plantilla ${template}." >&2
    exit 1
  fi
done

# 5. Validar estructura minima del proyecto
for required in compose.yaml backend/Dockerfile frontend/Dockerfile; do
  if [[ ! -f "${required}" ]]; then
    echo "[ERROR] Falta archivo requerido: ${required}" >&2
    exit 1
  fi
done

echo ""
echo "[LISTO] Ambiente preparado correctamente."
echo "Siguiente paso: ./scripts/run.sh dev | test | prod"
exit 0
