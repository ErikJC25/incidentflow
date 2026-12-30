/**
 * api.js — Única capa de acceso a la API REST de IncidentFlow.
 *
 * Ningún otro archivo debe llamar a fetch() directamente.
 * Las rutas, los campos y los códigos HTTP siguen el contrato congelado
 * en la sección 3.2 del Plan de Trabajo.
 *
 * Responsable: Mateo (Frontend)
 */

// ---------------------------------------------------------------------------
// Configuración
// ---------------------------------------------------------------------------

const CONFIG = {
  /**
   * true  -> responde con datos simulados, sin backend (Sprint 1).
   * false -> llama al backend real a través del proxy de Nginx (Sprint 2).
   *
   * Es la ÚNICA línea que hay que cambiar el día de la integración.
   */
  USAR_MOCK: true,

  /** Vacío = mismo origen. El proxy de Nginx redirige /api al backend. */
  BASE_URL: '',

  /** Retardo simulado en modo mock, para que la UI se comporte como con red. */
  RETARDO_MOCK_MS: 250,
};

// ---------------------------------------------------------------------------
// Catálogo de valores exactos (contrato, sección 3.3)
// ---------------------------------------------------------------------------

const PRIORIDADES = ['baja', 'media', 'alta', 'critica'];
const ESTADOS = ['pendiente', 'en_proceso', 'resuelta', 'cerrada'];
const ROLES = ['admin', 'usuario'];

/** Cómo se muestran en pantalla (la API siempre usa los valores de arriba). */
const ETIQUETAS = {
  prioridad: { baja: 'Baja', media: 'Media', alta: 'Alta', critica: 'Crítica' },
  estado: {
    pendiente: 'Pendiente',
    en_proceso: 'En proceso',
    resuelta: 'Resuelta',
    cerrada: 'Cerrada',
  },
  rol: { admin: 'Administrador', usuario: 'Usuario' },
};

// ---------------------------------------------------------------------------
// Error de API
// ---------------------------------------------------------------------------

class ApiError extends Error {
  constructor(status, mensaje, detalle = null) {
    super(mensaje);
    this.name = 'ApiError';
    this.status = status;
    this.detalle = detalle;
  }
}

const MENSAJES_POR_DEFECTO = {
  400: 'Los datos enviados no son válidos.',
  401: 'Credenciales inválidas o sesión expirada.',
  403: 'No tienes permisos para realizar esta acción.',
  404: 'El recurso solicitado no existe.',
  409: 'El recurso ya existe o está en un estado que no permite el cambio.',
  422: 'Los datos enviados no cumplen las reglas de validación.',
  500: 'Error interno del servidor.',
  503: 'El servicio no está disponible en este momento.',
};

// ---------------------------------------------------------------------------
// Sesión
// ---------------------------------------------------------------------------

const CLAVE_TOKEN = 'incidentflow_token';
const CLAVE_USUARIO = 'incidentflow_usuario';

const sesion = {
  guardar(token, usuario) {
    localStorage.setItem(CLAVE_TOKEN, token);
    localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
  },
  token() {
    return localStorage.getItem(CLAVE_TOKEN);
  },
  usuario() {
    const crudo = localStorage.getItem(CLAVE_USUARIO);
    return crudo ? JSON.parse(crudo) : null;
  },
  esAdmin() {
    const u = this.usuario();
    return Boolean(u && u.rol === 'admin');
  },
  activa() {
    return Boolean(this.token());
  },
  limpiar() {
    localStorage.removeItem(CLAVE_TOKEN);
    localStorage.removeItem(CLAVE_USUARIO);
  },
};

/** Redirige al login si no hay sesión. Se llama al cargar páginas protegidas. */
function exigirSesion() {
  if (!sesion.activa()) {
    window.location.href = 'index.html';
    return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Cliente HTTP
// ---------------------------------------------------------------------------

function cabeceras(conAuth = true) {
  const h = { 'Content-Type': 'application/json' };
  if (conAuth && sesion.token()) {
    h['Authorization'] = `Bearer ${sesion.token()}`;
  }
  return h;
}

async function solicitar(ruta, opciones = {}) {
  const { metodo = 'GET', cuerpo = null, conAuth = true } = opciones;

  const config = { method: metodo, headers: cabeceras(conAuth) };
  if (cuerpo !== null) config.body = JSON.stringify(cuerpo);

  let respuesta;
  try {
    respuesta = await fetch(`${CONFIG.BASE_URL}${ruta}`, config);
  } catch (error) {
    throw new ApiError(0, 'No se pudo conectar con el servidor.', error.message);
  }

  if (respuesta.status === 204) return null;

  let datos = null;
  const tipo = respuesta.headers.get('content-type') || '';
  if (tipo.includes('application/json')) {
    datos = await respuesta.json().catch(() => null);
  }

  if (!respuesta.ok) {
    const mensaje =
      (datos && (datos.detail || datos.message || datos.mensaje)) ||
      MENSAJES_POR_DEFECTO[respuesta.status] ||
      `Error ${respuesta.status}`;
    // Si la sesión caducó, limpiarla para no dejar un token muerto.
    if (respuesta.status === 401 && sesion.activa()) sesion.limpiar();
    throw new ApiError(respuesta.status, String(mensaje), datos);
  }

  return datos;
}

// ---------------------------------------------------------------------------
// Endpoints del contrato
// ---------------------------------------------------------------------------

const api = {
  // --- RNF08: monitoreo ---------------------------------------------------
  async salud() {
    if (CONFIG.USAR_MOCK) return mock.salud();
    return solicitar('/health', { conAuth: false });
  },

  // --- RF01: registro de usuarios -----------------------------------------
  async registrar({ nombre, email, password, rol = 'usuario' }) {
    if (CONFIG.USAR_MOCK) return mock.registrar({ nombre, email, password, rol });
    return solicitar('/api/auth/register', {
      metodo: 'POST',
      cuerpo: { nombre, email, password, rol },
      conAuth: false,
    });
  },

  // --- RF02: autenticación ------------------------------------------------
  async iniciarSesion({ email, password }) {
    const datos = CONFIG.USAR_MOCK
      ? await mock.iniciarSesion({ email, password })
      : await solicitar('/api/auth/login', {
          metodo: 'POST',
          cuerpo: { email, password },
          conAuth: false,
        });

    sesion.guardar(datos.access_token, datos.usuario);
    return datos;
  },

  async cerrarSesion() {
    try {
      if (!CONFIG.USAR_MOCK) {
        await solicitar('/api/auth/logout', { metodo: 'POST' });
      }
    } finally {
      // La sesión local se limpia aunque el servidor falle.
      sesion.limpiar();
    }
  },

  // --- RF06: usuarios asignables ------------------------------------------
  async usuarios() {
    if (CONFIG.USAR_MOCK) return mock.usuarios();
    return solicitar('/api/usuarios');
  },

  // --- RF03: crear incidencia ---------------------------------------------
  async crearIncidencia(incidencia) {
    if (CONFIG.USAR_MOCK) return mock.crearIncidencia(incidencia);
    return solicitar('/api/incidencias', { metodo: 'POST', cuerpo: incidencia });
  },

  // --- RF04 y RF08: listar y filtrar --------------------------------------
  async incidencias(filtros = {}) {
    if (CONFIG.USAR_MOCK) return mock.incidencias(filtros);
    const limpios = Object.fromEntries(
      Object.entries(filtros).filter(([, v]) => v !== '' && v != null)
    );
    const query = new URLSearchParams(limpios).toString();
    return solicitar(`/api/incidencias${query ? `?${query}` : ''}`);
  },

  // --- RF04: detalle ------------------------------------------------------
  async incidencia(id) {
    if (CONFIG.USAR_MOCK) return mock.incidencia(id);
    return solicitar(`/api/incidencias/${id}`);
  },

  // --- RF05 y RF07: actualizar y cambiar estado ---------------------------
  async actualizarIncidencia(id, cambios) {
    if (CONFIG.USAR_MOCK) return mock.actualizarIncidencia(id, cambios);
    return solicitar(`/api/incidencias/${id}`, { metodo: 'PUT', cuerpo: cambios });
  },

  // --- RF06: asignar responsable ------------------------------------------
  async asignarResponsable(id, responsableId) {
    if (CONFIG.USAR_MOCK) return mock.asignarResponsable(id, responsableId);
    return solicitar(`/api/incidencias/${id}/asignar`, {
      metodo: 'PATCH',
      cuerpo: { responsable_id: responsableId },
    });
  },

  // --- Regla 6: eliminar (solo admin) -------------------------------------
  async eliminarIncidencia(id) {
    if (CONFIG.USAR_MOCK) return mock.eliminarIncidencia(id);
    return solicitar(`/api/incidencias/${id}`, { metodo: 'DELETE' });
  },

  // --- RF09: historial de cambios -----------------------------------------
  async historial(id) {
    if (CONFIG.USAR_MOCK) return mock.historial(id);
    return solicitar(`/api/incidencias/${id}/historial`);
  },

  // --- RF10: panel de indicadores -----------------------------------------
  async indicadores() {
    if (CONFIG.USAR_MOCK) return mock.indicadores();
    return solicitar('/api/indicadores');
  },
};

// ---------------------------------------------------------------------------
// Backend simulado (solo activo mientras CONFIG.USAR_MOCK sea true)
//
// Reproduce las 6 reglas de negocio para que los mensajes de error de la UI
// sean reales desde el Sprint 1 y no haya que rehacerlos en la integración.
// ---------------------------------------------------------------------------

const mock = (() => {
  const espera = () => new Promise((r) => setTimeout(r, CONFIG.RETARDO_MOCK_MS));

  const usuariosDemo = [
    { id: 1, nombre: 'Admin IncidentFlow', email: 'admin@incidentflow.ec', rol: 'admin', password: 'Admin123' },
    { id: 2, nombre: 'Mateo Soporte', email: 'mateo@incidentflow.ec', rol: 'usuario', password: 'Usuario123' },
    { id: 3, nombre: 'Daniel Soporte', email: 'daniel@incidentflow.ec', rol: 'usuario', password: 'Usuario123' },
  ];

  let incidenciasDemo = [
    { id: 1, titulo: 'El correo corporativo no envía adjuntos', descripcion: 'Falla al adjuntar archivos mayores a 2 MB.', prioridad: 'alta', estado: 'pendiente', fecha_registro: '2026-12-20', fecha_resolucion: null, responsable_id: 2 },
    { id: 2, titulo: 'Impresora de contabilidad sin conexión', descripcion: 'No aparece en la red desde el lunes.', prioridad: 'media', estado: 'en_proceso', fecha_registro: '2026-12-21', fecha_resolucion: null, responsable_id: 3 },
    { id: 3, titulo: 'Caída intermitente del ERP', descripcion: 'Se desconecta cada 20 minutos aproximadamente.', prioridad: 'critica', estado: 'en_proceso', fecha_registro: '2026-12-22', fecha_resolucion: null, responsable_id: 2 },
    { id: 4, titulo: 'Solicitud de acceso a carpeta compartida', descripcion: 'Nuevo integrante del área de ventas.', prioridad: 'baja', estado: 'resuelta', fecha_registro: '2026-12-18', fecha_resolucion: '2026-12-19', responsable_id: 3 },
    { id: 5, titulo: 'Teclado defectuoso en recepción', descripcion: 'Varias teclas no responden.', prioridad: 'baja', estado: 'cerrada', fecha_registro: '2026-12-15', fecha_resolucion: '2026-12-16', responsable_id: 2 },
  ];

  let historialDemo = [
    { id: 1, incidencia_id: 2, campo: 'estado', valor_anterior: 'pendiente', valor_nuevo: 'en_proceso', usuario_id: 1, fecha: '2026-12-22' },
    { id: 2, incidencia_id: 3, campo: 'prioridad', valor_anterior: 'alta', valor_nuevo: 'critica', usuario_id: 1, fecha: '2026-12-23' },
  ];

  let siguienteId = 6;
  let siguienteHistorial = 3;

  // --- Persistencia del estado simulado -----------------------------------
  // Sin esto el estado se perderia en cada cambio de pagina: crear una
  // incidencia y abrir su detalle daria 404. Se usa sessionStorage para que
  // al cerrar la pestana se vuelva a los datos iniciales.
  const CLAVE_ESTADO = 'incidentflow_mock';

  function guardarEstado() {
    try {
      sessionStorage.setItem(CLAVE_ESTADO, JSON.stringify({
        usuarios: usuariosDemo,
        incidencias: incidenciasDemo,
        historial: historialDemo,
        siguienteId,
        siguienteHistorial,
      }));
    } catch (error) {
      // sessionStorage no disponible: el modo simulado sigue sin persistir.
    }
  }

  (function restaurarEstado() {
    try {
      const crudo = sessionStorage.getItem(CLAVE_ESTADO);
      if (!crudo) return;
      const guardado = JSON.parse(crudo);
      usuariosDemo.length = 0;
      usuariosDemo.push(...guardado.usuarios);
      incidenciasDemo = guardado.incidencias;
      historialDemo = guardado.historial;
      siguienteId = guardado.siguienteId;
      siguienteHistorial = guardado.siguienteHistorial;
    } catch (error) {
      // Estado guardado corrupto: se arranca con los datos iniciales.
    }
  })();

  const sinPassword = (u) => ({ id: u.id, nombre: u.nombre, email: u.email, rol: u.rol });
  const copia = (o) => JSON.parse(JSON.stringify(o));

  return {
    async salud() {
      await espera();
      return { status: 'ok', db: 'ok' };
    },

    async registrar({ nombre, email, password, rol }) {
      await espera();
      if (!nombre || !nombre.trim()) throw new ApiError(400, 'El nombre es obligatorio.');
      if (!email || !email.includes('@')) throw new ApiError(400, 'El correo no tiene un formato válido.');
      if (!password || password.length < 6) throw new ApiError(400, 'La contraseña debe tener al menos 6 caracteres.');
      if (usuariosDemo.some((u) => u.email === email)) {
        throw new ApiError(409, 'Ya existe una cuenta registrada con ese correo.');
      }
      const nuevo = { id: usuariosDemo.length + 1, nombre: nombre.trim(), email, rol: ROLES.includes(rol) ? rol : 'usuario', password };
      usuariosDemo.push(nuevo);
      guardarEstado();
      return sinPassword(nuevo);
    },

    async iniciarSesion({ email, password }) {
      await espera();
      const u = usuariosDemo.find((x) => x.email === email && x.password === password);
      if (!u) throw new ApiError(401, 'Correo o contraseña incorrectos.');
      return { access_token: `mock-token-${u.id}`, token_type: 'bearer', usuario: sinPassword(u) };
    },

    async usuarios() {
      await espera();
      return usuariosDemo.map(sinPassword);
    },

    // Regla 1: título obligatorio. Regla 2: prioridad válida. Regla 5: fechas coherentes.
    async crearIncidencia(datos) {
      await espera();
      if (!datos.titulo || !datos.titulo.trim()) {
        throw new ApiError(422, 'El título de la incidencia es obligatorio.');
      }
      if (!PRIORIDADES.includes(datos.prioridad)) {
        throw new ApiError(422, `La prioridad debe ser una de: ${PRIORIDADES.join(', ')}.`);
      }
      if (datos.fecha_resolucion && datos.fecha_resolucion < datos.fecha_registro) {
        throw new ApiError(422, 'La fecha de resolución no puede ser anterior a la de registro.');
      }
      if (datos.responsable_id && !usuariosDemo.some((u) => u.id === Number(datos.responsable_id))) {
        throw new ApiError(400, 'El responsable asignado no existe.');
      }
      const nueva = {
        id: siguienteId++,
        titulo: datos.titulo.trim(),
        descripcion: datos.descripcion || '',
        prioridad: datos.prioridad,
        estado: 'pendiente',
        fecha_registro: datos.fecha_registro,
        fecha_resolucion: datos.fecha_resolucion || null,
        responsable_id: datos.responsable_id ? Number(datos.responsable_id) : null,
      };
      incidenciasDemo.push(nueva);
      guardarEstado();
      return copia(nueva);
    },

    async incidencias(filtros = {}) {
      await espera();
      let lista = copia(incidenciasDemo);
      if (filtros.prioridad) lista = lista.filter((i) => i.prioridad === filtros.prioridad);
      if (filtros.estado) lista = lista.filter((i) => i.estado === filtros.estado);
      if (filtros.responsable_id) lista = lista.filter((i) => i.responsable_id === Number(filtros.responsable_id));
      if (filtros.q) {
        const t = String(filtros.q).toLowerCase();
        lista = lista.filter((i) => i.titulo.toLowerCase().includes(t) || i.descripcion.toLowerCase().includes(t));
      }
      return lista;
    },

    async incidencia(id) {
      await espera();
      const i = incidenciasDemo.find((x) => x.id === Number(id));
      if (!i) throw new ApiError(404, 'La incidencia solicitada no existe.');
      return copia(i);
    },

    // Regla 3: una incidencia cerrada no se modifica salvo con reabrir.
    async actualizarIncidencia(id, cambios) {
      await espera();
      const i = incidenciasDemo.find((x) => x.id === Number(id));
      if (!i) throw new ApiError(404, 'La incidencia solicitada no existe.');

      const reabre = cambios.reabrir === true || (i.estado === 'cerrada' && ['pendiente', 'en_proceso'].includes(cambios.estado));
      if (i.estado === 'cerrada' && !reabre) {
        throw new ApiError(409, 'La incidencia está cerrada. Debes reabrirla antes de modificarla.');
      }
      if (cambios.titulo !== undefined && !String(cambios.titulo).trim()) {
        throw new ApiError(422, 'El título de la incidencia es obligatorio.');
      }
      if (cambios.prioridad !== undefined && !PRIORIDADES.includes(cambios.prioridad)) {
        throw new ApiError(422, `La prioridad debe ser una de: ${PRIORIDADES.join(', ')}.`);
      }
      if (cambios.estado !== undefined && !ESTADOS.includes(cambios.estado)) {
        throw new ApiError(422, `El estado debe ser uno de: ${ESTADOS.join(', ')}.`);
      }
      const fechaFinal = cambios.fecha_resolucion !== undefined ? cambios.fecha_resolucion : i.fecha_resolucion;
      if (fechaFinal && fechaFinal < i.fecha_registro) {
        throw new ApiError(422, 'La fecha de resolución no puede ser anterior a la de registro.');
      }

      // Reabrir se trata como un cambio de estado más, para que quede
      // registrado en el historial igual que cualquier otra modificación (RF09).
      const efectivos = { ...cambios };
      delete efectivos.reabrir;
      if (reabre && efectivos.estado === undefined) efectivos.estado = 'pendiente';

      for (const campo of ['titulo', 'descripcion', 'prioridad', 'estado', 'fecha_resolucion', 'responsable_id']) {
        if (efectivos[campo] !== undefined && efectivos[campo] !== i[campo]) {
          historialDemo.push({
            id: siguienteHistorial++,
            incidencia_id: i.id,
            campo,
            valor_anterior: i[campo],
            valor_nuevo: efectivos[campo],
            usuario_id: sesion.usuario() ? sesion.usuario().id : 1,
            fecha: new Date().toISOString().slice(0, 10),
          });
          i[campo] = efectivos[campo];
        }
      }
      guardarEstado();
      return copia(i);
    },

    // Regla 4: solo se asigna a un usuario existente.
    async asignarResponsable(id, responsableId) {
      await espera();
      const i = incidenciasDemo.find((x) => x.id === Number(id));
      if (!i) throw new ApiError(404, 'La incidencia solicitada no existe.');
      if (!usuariosDemo.some((u) => u.id === Number(responsableId))) {
        throw new ApiError(400, 'El responsable asignado no existe.');
      }
      i.responsable_id = Number(responsableId);
      guardarEstado();
      return copia(i);
    },

    // Regla 6: solo un admin puede eliminar.
    async eliminarIncidencia(id) {
      await espera();
      if (!sesion.esAdmin()) {
        throw new ApiError(403, 'Solo un administrador puede eliminar incidencias.');
      }
      const antes = incidenciasDemo.length;
      incidenciasDemo = incidenciasDemo.filter((x) => x.id !== Number(id));
      if (incidenciasDemo.length === antes) {
        throw new ApiError(404, 'La incidencia solicitada no existe.');
      }
      guardarEstado();
      return { message: 'Incidencia eliminada' };
    },

    async historial(id) {
      await espera();
      if (!incidenciasDemo.some((x) => x.id === Number(id))) {
        throw new ApiError(404, 'La incidencia solicitada no existe.');
      }
      return copia(historialDemo.filter((h) => h.incidencia_id === Number(id)));
    },

    async indicadores() {
      await espera();
      const contar = (campo, valores) =>
        Object.fromEntries(valores.map((v) => [v, incidenciasDemo.filter((i) => i[campo] === v).length]));
      return {
        total: incidenciasDemo.length,
        por_estado: contar('estado', ESTADOS),
        por_prioridad: contar('prioridad', PRIORIDADES),
      };
    },
  };
})();
