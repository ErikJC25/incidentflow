#!/usr/bin/env bash
# run.sh — Inicia los servicios de IncidentFlow segun el ambiente indicado.
# Uso: ./scripts/run.sh [dev|test|prod]

set -euo pipefail

ENV_NAME="${1:-dev}"

case "${ENV_NAME}" in
  dev|test|prod)
    ;;
  *)
    echo "[ERROR] Ambiente invalido: '${ENV_NAME}'." >&2
    echo "Uso correcto: ./scripts/run.sh [dev|test|prod]" >&2
    exit 1
    ;;
esac

ENV_FILE=".env.${ENV_NAME}"
if [[ ! -f "${ENV_FILE}" ]]; then
  echo "[ERROR] No existe ${ENV_FILE}. Ejecuta primero: ./scripts/setup.sh" >&2
  exit 1
fi

COMPOSE_FILES=(-f compose.yaml)
if [[ "${ENV_NAME}" == "test" ]]; then
  COMPOSE_FILES+=(-f compose.test.yaml)
fi

echo "============================================"
echo "  IncidentFlow — Iniciando ambiente: ${ENV_NAME}"
echo "============================================"

echo "[1/3] Validando configuracion de Docker Compose..."
docker compose "${COMPOSE_FILES[@]}" --env-file "${ENV_FILE}" config >/dev/null

echo "[2/3] Construyendo y levantando contenedores..."
docker compose "${COMPOSE_FILES[@]}" --env-file "${ENV_FILE}" up -d --build

echo "[3/3] Estado actual de los servicios:"
docker compose "${COMPOSE_FILES[@]}" --env-file "${ENV_FILE}" ps

echo ""
echo "[OK] Ambiente '${ENV_NAME}' levantado correctamente."
echo "Para ver logs:   docker compose --env-file ${ENV_FILE} logs -f"
echo "Para detener:    docker compose --env-file ${ENV_FILE} down"
exit 0
