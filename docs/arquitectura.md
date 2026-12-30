# Arquitectura del Sistema — IncidentFlow

## 1. Enfoque arquitectónico

**IncidentFlow** utiliza una arquitectura de **monolito modular desplegado en 3 contenedores independientes** mediante Docker Compose:

1. **`frontend` (Nginx):** Sirve la interfaz web (HTML, CSS y JavaScript Vanilla) y actúa como *reverse proxy* para redirigir `/api/*` y `/health` hacia el contenedor del backend.
2. **`backend` (Python + FastAPI):** Concentra la API REST, autenticación, lógica de negocio (las 6 reglas obligatorias), generación de logs y el endpoint de monitoreo `/health`. Internamente se organiza en módulos (`core`, `models`, `schemas`, `services`, `routers`).
3. **`db` (PostgreSQL 16):** Persistencia relacional de usuarios, incidencias e historial de cambios mediante un volumen Docker persistente.

> **Justificación:** Un monolito modular en el backend reduce la complejidad operativa (ideal para un equipo de 4 personas) y permite mantener la separación de responsabilidades en clases/módulos. Al servir el frontend en un contenedor Nginx independiente, se cumple el requisito de contar con **al menos dos servicios de aplicación diferenciados** más un mecanismo de persistencia de datos.

---

## 2. Diagrama de arquitectura

```mermaid
flowchart LR
    U["Usuario / Navegador<br/>(o Apache JMeter / Selenium)"]

    subgraph Docker["Red interna Docker Compose (incidentflow)"]
        FE["frontend (Nginx)<br/>Puerto host: 8080 -> 80<br/>HTML / CSS / JS Vanilla"]
        BE["backend (FastAPI + Uvicorn)<br/>Puerto interno: 8000<br/>API REST /api/*<br/>/health | /docs"]
        DB[("db (PostgreSQL 16)<br/>Puerto interno: 5432<br/>Volumen persistente")]
    end

    U -- "HTTP :8080" --> FE
    FE -- "Proxy /api/* y /health" --> BE
    BE -- "SQLAlchemy (DATABASE_URL)" --> DB
```

---

## 3. Componentes e infraestructura

| Componente | Tecnología | Puerto (contenedor / host) | Responsabilidad principal |
| :--- | :--- | :--- | :--- |
| **Frontend** | HTML + CSS + JS (Nginx) | `80` / `8080` (PROD), `8081` (DEV) | Interfaz web para RF01–RF10 y proxy hacia la API |
| **Backend / API REST** | Python + FastAPI | `8000` / interno (expuesto en DEV si aplica) | Reglas de negocio, auth con hash (`bcrypt`), JWT, historial, indicadores y `/health` |
| **Base de datos** | PostgreSQL 16 | `5432` / interno | Persistencia con volumen Docker |
| **Automatización** | Bash (`setup.sh`, `run.sh`, `test.sh`) | N/A | Preparar entorno, levantar ambientes y ejecutar pruebas |
| **CI/CD** | GitHub Actions | N/A | Validación estática, pruebas, build Docker, `compose config`, despliegue y reportes |
| **Monitoreo** | `/health` + `logging` + `docker compose logs` | N/A | Detección de fallos, trazabilidad de eventos y verificación de recuperación |

---

## 4. Comunicación entre servicios

1. El usuario accede a `http://localhost:8080`.
2. **Nginx (`frontend`)** entrega los archivos estáticos (`index.html`, `dashboard.html`, `incidencia.html`).
3. Cuando el JavaScript hace `fetch("/api/...")`, Nginx reenvía la petición a `http://backend:8000/api/...` usando el DNS interno de Docker Compose.
4. **FastAPI (`backend`)** valida el token JWT y las reglas de negocio en `GestorIncidencias`, consulta o modifica **PostgreSQL (`db`)** usando `DATABASE_URL` (variable de entorno), registra el evento en los logs y responde en JSON.
5. Para monitoreo, `GET /health` comprueba que tanto el backend como la conexión a PostgreSQL estén operativos (`200 OK` o `503 Service Unavailable`).
