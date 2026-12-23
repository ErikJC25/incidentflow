# Arquitectura de IncidentFlow *(Borrador — Fase 0)*

## 1. Visión General
IncidentFlow sigue una arquitectura de **Monolito Modular en 3 contenedores** orquestados con Docker Compose:

```text
[ Navegador ] ---> [ frontend (Nginx :8080) ] ---> [ backend (FastAPI :8000) ] ---> [ db (PostgreSQL :5432) ]
                                                        |
                                                        +--> /health  (Monitoreo)
                                                        +--> /docs    (Swagger API)
                                                        +--> Logs estructurados
```

## 2. Componentes
- **Frontend (`nginx`):** HTML, CSS y JavaScript Vanilla. Consume la API mediante `fetch()` hacia `/api`.
- **Backend (`fastapi`):** Organizado en capas:
  - `core/`: configuración, seguridad (`bcrypt` + JWT) y conexión SQLAlchemy.
  - `models/`: `Usuario`, `Incidencia`, `HistorialCambio`.
  - `schemas/`: validación Pydantic.
  - `services/`: `GestorIncidencias` con las 6 reglas de negocio.
  - `routers/`: `auth`, `incidencias`, `indicadores`, `health`.
- **Base de datos (`postgres:16`):** Persistencia con volumen Docker.

## 3. Reglas de Negocio Clave
1. No permitir incidencia con `titulo` vacío.
2. `prioridad` solo acepta `baja`, `media`, `alta`, `critica`.
3. Incidencia `cerrada` no se modifica salvo con `"reabrir": true`.
4. Solo asignar `responsable_id` a un usuario existente.
5. `fecha_resolucion >= fecha_registro` cuando se informa.
6. Solo `admin` puede eliminar (`DELETE`) una incidencia.

> *Pendiente de completar en Sprint 1/2: diagrama de red Docker, puertos por ambiente y decisiones técnicas finales.*
