# Plan de Pruebas — IncidentFlow *(Borrador — Fase 0)*

> **Responsable:** Gonzalo (QA / V&V Lead)  
> **Estado:** Borrador inicial (a completar en Sprint 1)

## 1. Objetivo
Verificar y validar que **IncidentFlow** cumpla los requerimientos funcionales (`RF01`–`RF10`), no funcionales (`RNF`), las 6 reglas de negocio y los criterios de rendimiento acordados.

## 2. Alcance
- **Incluye:** API REST (`/api/*`), `/health`, reglas de negocio en `GestorIncidencias`, clases OO, integración Backend–BD, flujos clave de UI web (Selenium) y rendimiento (JMeter).
- **No incluye:** Pruebas de penetración avanzadas ni infraestructura cloud de pago.

## 3. Estrategia y Niveles de Prueba
| Nivel | Herramienta | Mínimo / Meta |
| :--- | :--- | :--- |
| Unitarias | `pytest` + `pytest-cov` | Mín. 8 pruebas (meta cobertura ≥ 80%) |
| Orientadas a Objetos | `pytest` + `unittest.mock` | Mín. 3 pruebas |
| Integración | `pytest` | Mín. 5 pruebas |
| Sistema (API) | `pytest` + `requests` | Mín. 5 pruebas (incl. negativas y límites) |
| Sistema (Web / UI) | `pytest` + `Selenium` | 3 a 5 flujos clave |
| Rendimiento | Apache JMeter | Carga (20u × 3 min, p95 < 2s) y Estrés (20/40/60u) |

## 4. Criterios de Entrada y Salida
- **Entrada:** Contrato API congelado (Fase 0) y PRs integrados en `develop`.
- **Salida:** 100% de pruebas críticas en verde, cobertura ≥ 80%, defectos críticos/altos cerrados en `docs/registro_defectos.md`.

## 5. Ambiente de Pruebas
- Contenedores Docker aislados (`compose.test.yaml` + `.env.test.example`).

## 6. Riesgos
- *(Pendiente de completar)*

## 7. Cronograma
- Sprint 0: Borrador del plan.
- Sprint 1: Diseño de 25+ casos y archivos `.jmx`.
- Sprint 2: Ejecución de suites, cobertura, JMeter y cierre de defectos.

## 8. Entregables
- `docs/casos_prueba.md`
- `docs/registro_defectos.md`
- Suites en `tests/` y reportes en `jmeter/reportes/` y `docs/evidencias/vv/`.

## 9. Roles y Responsabilidades
- **Gonzalo:** Plan, casos, `pytest`, cobertura, JMeter y registro de defectos.
- **Mateo:** Pruebas Selenium UI y corrección de defectos visuales.
- **Daniel:** Corrección de defectos de Backend/reglas de negocio.
- **Erik:** Integración en `scripts/test.sh` y GitHub Actions.
