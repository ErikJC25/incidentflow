# IncidentFlow

Sistema de gestión de incidencias desarrollado como proyecto integrador para **DevOps** y **Verificación y Validación de Software (V&V)**.

## Equipo
- **Erik:** DevOps, Arquitectura y Scrum Master
- **Daniel:** Backend y Base de Datos (FastAPI + PostgreSQL)
- **Mateo:** Frontend (HTML/CSS/JS + Nginx) y Pruebas Web (Selenium)
- **Gonzalo:** QA / V&V Lead (`pytest`, cobertura y Apache JMeter)

## Arquitectura
Monolito modular en 3 contenedores Docker:
- `frontend` (Nginx `:8080`)
- `backend` (FastAPI `:8000`)
- `db` (PostgreSQL 16 `:5432`)

## Estructura del Repositorio
- `.github/workflows/`: Pipeline CI/CD (GitHub Actions)
- `backend/`: API REST FastAPI, modelos ORM, schemas, servicios y routers
- `frontend/`: Interfaz web estática servida con Nginx
- `scripts/`: Scripts de automatización (`setup.sh`, `run.sh`, `test.sh`)
- `tests/`: Suites `pytest` (unitarias, OO, integración, sistema API y Selenium)
- `jmeter/`: Planes y reportes de carga y estrés
- `docs/`: Arquitectura, ambientes, plan de pruebas, casos, defectos y evidencias

## Configuración inicial
1. Clonar el repositorio y cambiar a la rama `develop`:
   ```bash
   git checkout develop
   ```
2. Copiar la plantilla de variables de entorno:
   ```bash
   cp .env.example .env
   ```
3. *(Próximamente en Fase 1/2)* Ejecutar `scripts/setup.sh` y `scripts/run.sh dev`.
