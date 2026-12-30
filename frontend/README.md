# Frontend de IncidentFlow

Interfaz web de la plataforma. HTML, CSS y JavaScript sin framework, servida por Nginx,
que además hace de *reverse proxy* hacia el backend.

**Responsable:** Mateo · **Tarjetas:** T-12, T-13, T-14, T-15, T-27

---

## 1. Cómo levantarlo

### Sin Docker, para desarrollo rápido

```bash
cd frontend
python3 -m http.server 8081
```

Abre `http://localhost:8081`. Funciona **sin backend**: ver la sección 2.

### Con Docker

```bash
docker build -t incidentflow-frontend:1.0 ./frontend
docker run -d -p 8081:80 incidentflow-frontend:1.0
```

Dentro de `compose.yaml` el servicio se llama `frontend`, escucha en el puerto `80`
del contenedor y espera encontrar al backend en `backend:8000`.

---

## 2. Interruptor de datos simulados

`js/api.js`, primera sección:

```javascript
const CONFIG = {
  USAR_MOCK: true,   // <- cambiar a false cuando el backend esté disponible
  BASE_URL: '',
};
```

Con `USAR_MOCK: true` el frontend no llama a la red: responde desde un backend
simulado que **reproduce las 6 reglas de negocio con sus códigos HTTP reales**
(422 título vacío, 422 prioridad inválida, 422 fecha incoherente, 400 responsable
inexistente, 409 incidencia cerrada, 403 borrado sin ser admin).

Eso permite desarrollar y probar la interfaz sin esperar al backend. **El día de la
integración solo se cambia esa línea a `false`.**

### Cuentas de prueba del modo simulado

| Correo | Contraseña | Rol |
| --- | --- | --- |
| `admin@incidentflow.ec` | `Admin123` | admin |
| `mateo@incidentflow.ec` | `Usuario123` | usuario |
| `daniel@incidentflow.ec` | `Usuario123` | usuario |

---

## 3. Contrato que consume el frontend

Para Daniel. Esto es exactamente lo que el navegador envía y espera, según la
sección 3.2 del Plan de Trabajo. Si algo cambia en el backend, avisar para ajustar
`js/api.js`.

| RF | Método | Ruta | Auth | Notas |
| --- | --- | --- | --- | --- |
| RNF08 | GET | `/health` | No | Espera `{"status":"ok","db":"ok"}` |
| RF01 | POST | `/api/auth/register` | No | Envía `nombre`, `email`, `password`, `rol` |
| RF02 | POST | `/api/auth/login` | No | Espera `access_token`, `token_type`, `usuario` |
| RF02 | POST | `/api/auth/logout` | Sí | — |
| RF06 | GET | `/api/usuarios` | Sí | Para los selectores de responsable |
| RF03 | POST | `/api/incidencias` | Sí | El estado inicial lo fija el backend |
| RF04/RF08 | GET | `/api/incidencias` | Sí | Filtros `?prioridad=&estado=&responsable_id=&q=` |
| RF04 | GET | `/api/incidencias/{id}` | Sí | — |
| RF05/RF07 | PUT | `/api/incidencias/{id}` | Sí | Acepta `reabrir: true` para la Regla 3 |
| RF06 | PATCH | `/api/incidencias/{id}/asignar` | Sí | `{"responsable_id": N}` |
| Regla 6 | DELETE | `/api/incidencias/{id}` | Admin | Espera 403 si no es admin |
| RF09 | GET | `/api/incidencias/{id}/historial` | Sí | — |
| RF10 | GET | `/api/indicadores` | Sí | `{total, por_estado, por_prioridad}` |

El token viaja en la cabecera `Authorization: Bearer <token>`.

### Valores exactos

Sin tildes y en minúsculas. Las tildes solo se usan al mostrarlos en pantalla.

- **Prioridad:** `baja`, `media`, `alta`, `critica`
- **Estado:** `pendiente`, `en_proceso`, `resuelta`, `cerrada`
- **Rol:** `admin`, `usuario`
- **Fechas:** `YYYY-MM-DD`

### Mensajes de error

El frontend muestra `detail`, `message` o `mensaje` del cuerpo JSON si viene;
si no, usa un texto por defecto según el código HTTP. Devolver un `detail` claro
desde FastAPI mejora directamente lo que ve el usuario.

---

## 4. Selectores para pruebas automatizadas

Para Gonzalo y para T-27. **Localizar siempre por `data-test`**, nunca por clase CSS
ni por el texto visible: así un cambio de diseño no rompe las pruebas.

```python
driver.find_element(By.CSS_SELECTOR, '[data-test="btn-login"]')
```

### index.html

`tab-login` · `tab-registro` · `form-login` · `login-email` · `login-password` ·
`btn-login` · `aviso-login` · `error-login-email` · `error-login-password` ·
`form-registro` · `registro-nombre` · `registro-email` · `registro-password` ·
`btn-registro` · `aviso-registro` · `error-registro-nombre` · `error-registro-email` ·
`error-registro-password`

### dashboard.html

`usuario-nombre` · `usuario-rol` · `btn-logout` · `btn-nueva-incidencia` ·
`aviso-dashboard` · `indicador-total` · `indicador-pendiente` · `indicador-en_proceso` ·
`indicador-resuelta` · `indicador-cerrada` · `indicador-criticas` · `form-filtros` ·
`filtro-busqueda` · `filtro-prioridad` · `filtro-estado` · `filtro-responsable` ·
`btn-filtrar` · `btn-limpiar` · `tabla-incidencias` · `contador-resultados` ·
`fila-incidencia` · `estado-vacio` · `enlace-incidencia-{id}` · `btn-eliminar-{id}`

### incidencia.html

`titulo-pagina` · `subtitulo-pagina` · `btn-volver` · `aviso-incidencia` ·
`aviso-cerrada` · `form-incidencia` · `campo-titulo` · `campo-descripcion` ·
`campo-prioridad` · `campo-estado` · `campo-fecha-registro` · `campo-fecha-resolucion` ·
`campo-responsable` · `error-titulo` · `error-prioridad` · `error-fecha-resolucion` ·
`btn-guardar` · `btn-reabrir` · `btn-eliminar` · `historial` · `historial-item` ·
`historial-vacio`

### Detalle importante sobre el borrado

Los botones de eliminar **no usan `confirm()` del navegador**. Piden confirmación en
dos pasos: el primer clic cambia el texto a «¿Confirmar?» y el segundo ejecuta el
borrado. Se hizo así a propósito, porque los diálogos nativos son frágiles en Selenium.
En la prueba hay que hacer clic dos veces.

---

## 5. Estructura

```
frontend/
├── index.html          Login y registro            (RF01, RF02)
├── dashboard.html      Indicadores, listado, filtros (RF04, RF08, RF10)
├── incidencia.html     Alta, edición, historial    (RF03, RF05–RF07, RF09)
├── css/styles.css      Hoja de estilos única
├── js/
│   ├── api.js          Única capa de red + backend simulado
│   ├── ui.js           Auxiliares de DOM compartidos
│   ├── auth.js         Lógica de index.html
│   └── incidencias.js  Lógica de dashboard.html e incidencia.html
├── Dockerfile          Imagen Nginx
├── nginx.conf          Estáticos + proxy /api y /health
└── .dockerignore
```

Separación de responsabilidades (RNF05): ningún archivo salvo `api.js` llama a la red,
y `ui.js` no conoce ni la API ni las reglas de negocio.

---

## 6. Qué queda pendiente

- **T-27:** suite de Selenium. Cubrir las cinco dimensiones que pide la rúbrica:
  funcionalidad, manejo de errores, seguridad básica, usabilidad y compatibilidad.
- **Integración real:** poner `USAR_MOCK` en `false` y verificar el proxy de Nginx
  contra el backend dentro de `compose.yaml`.
