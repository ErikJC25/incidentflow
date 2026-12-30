# Administración de Ambientes — IncidentFlow

El proyecto maneja **tres ambientes diferenciados** mediante archivos `.env` (no versionados) y Docker Compose. En el repositorio **solo existen plantillas `.env.*.example` sin contraseñas reales**.

## 1. Comparativa de ambientes

| Parámetro | `DEV` (Desarrollo) | `TEST` (Pruebas) | `PROD` (Demostración / Producción) |
| :--- | :--- | :--- | :--- |
| **Propósito** | Implementación y depuración local | Ejecución de pruebas automatizadas y CI | Demostración final del sistema |
| **Archivo de plantilla** | `.env.dev.example` | `.env.test.example` | `.env.prod.example` |
| **Archivo local (ignorado en Git)** | `.env.dev` | `.env.test` | `.env.prod` |
| **Variable `APP_ENV`** | `dev` | `test` | `prod` |
| **Nivel de logs (`LOG_LEVEL`)** | `DEBUG` | `INFO` | `WARNING` |
| **Base de datos** | `incidentflow_dev` | `incidentflow_test` | `incidentflow_prod` |
| **Puerto Frontend** | `8081` | `8082` | `8080` |
| **Puerto Backend** | `8000` | `8001` | `8000` |
| **Persistencia de BD** | Volumen Docker `postgres_data` | `tmpfs` (en memoria, efímero) | Volumen Docker `postgres_data` |
| **Política de reinicio** | `unless-stopped` | `no` | `unless-stopped` |
| **Override Compose** | Ninguno (`compose.yaml`) | `compose.test.yaml` | Ninguno (`compose.yaml`) |

## 2. Cómo crear los archivos `.env` locales

```bash
cp .env.dev.example  .env.dev
cp .env.test.example .env.test
cp .env.prod.example .env.prod
```

O de forma automática ejecutando `./scripts/setup.sh`.

> **Seguridad:** Nunca subas archivos `.env`, `.env.dev`, `.env.test` o `.env.prod` a GitHub. Todos están bloqueados en `.gitignore`.

## 3. Cómo levantar cada ambiente

```bash
# Desarrollo
./scripts/run.sh dev

# Pruebas (usa compose.test.yaml con BD efimera)
./scripts/run.sh test

# Produccion / Demostracion
./scripts/run.sh prod
```

## 4. Comandos Docker mínimos de verificación

```bash
docker build -t incidentflow-backend:1.0 ./backend
docker images
docker compose --env-file .env.prod config
docker compose --env-file .env.prod up -d
docker compose --env-file .env.prod ps
docker compose --env-file .env.prod logs
docker compose --env-file .env.prod down
```
