# Dockerfile del servicio `backend` de IncidentFlow (FastAPI + Uvicorn).
#
# Construir:  docker build -t incidentflow-backend:1.0 ./backend
# Ejecutar:   docker run -d -p 8000:8000 --env-file .env incidentflow-backend:1.0

FROM python:3.12-slim

LABEL org.opencontainers.image.title="IncidentFlow Backend" \
      org.opencontainers.image.description="API REST con FastAPI y PostgreSQL" \
      org.opencontainers.image.authors="Erik, Daniel"

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

# Dependencias del sistema minimas para psycopg2 y healthcheck
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Instalar dependencias Python (aprovecha cache de Docker)
COPY requirements.txt .
RUN pip install --upgrade pip && pip install -r requirements.txt

# Copiar el codigo fuente del backend
COPY app ./app
COPY seed.py .

# Usuario no privilegiado por seguridad basica
RUN adduser --disabled-password --gecos "" appuser && chown -R appuser:appuser /app
USER appuser

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD curl -fsS http://localhost:8000/health || exit 1

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
