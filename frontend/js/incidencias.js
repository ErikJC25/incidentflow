/**
 * incidencias.js — Lógica de las pantallas de incidencias.
 *
 *   iniciarPanel()      -> dashboard.html   (T-13: RF04, RF08, RF10)
 *   iniciarIncidencia() -> incidencia.html  (T-14: RF03, RF05, RF06, RF07, RF09)
 *
 * Depende de api.js (red) y ui.js (DOM). Aquí no se usa fetch().
 *
 * Responsable: Mateo (Frontend)
 */

/* eslint-disable no-unused-vars */

/** Caché de usuarios, para traducir responsable_id a un nombre legible. */
let _usuarios = [];

function nombreResponsable(id) {
  if (!id) return null;
  const u = _usuarios.find((x) => x.id === Number(id));
  return u ? u.nombre : `Usuario ${id}`;
}

async function cargarUsuarios() {
  if (_usuarios.length) return _usuarios;
  try {
    _usuarios = await api.usuarios();
  } catch (error) {
    _usuarios = [];
  }
  return _usuarios;
}

/** Rellena un select con los usuarios disponibles (RF06). */
function llenarSelectUsuarios(select) {
  if (!select) return;
  const valores = _usuarios.map((u) => String(u.id));
  const etiquetas = Object.fromEntries(_usuarios.map((u) => [String(u.id), u.nombre]));
  llenarSelect(select, valores, etiquetas);
}

// ===========================================================================
//  dashboard.html — T-13
// ===========================================================================

async function iniciarPanel() {
  if (!exigirSesion()) return;
  montarBarra();

  const formFiltros = $('#form-filtros');
  const btnLimpiar = $('#btn-limpiar');

  // Los manejadores se conectan ANTES de cualquier espera. Si se conectaran
  // despues de un `await`, durante esos milisegundos el formulario no tendria
  // quien lo intercepte y el navegador haria un envio nativo, recargando la
  // pagina y perdiendo lo escrito.
  formFiltros.addEventListener('submit', (evento) => {
    evento.preventDefault();
    cargarListado();
  });

  btnLimpiar.addEventListener('click', () => {
    formFiltros.reset();
    cargarListado();
  });

  llenarSelect($('#filtro-prioridad'), PRIORIDADES, ETIQUETAS.prioridad);
  llenarSelect($('#filtro-estado'), ESTADOS, ETIQUETAS.estado);

  await cargarUsuarios();
  llenarSelectUsuarios($('#filtro-responsable'));

  await Promise.all([cargarIndicadores(), cargarListado()]);
}

/** RF10 — Panel de indicadores. */
async function cargarIndicadores() {
  try {
    const ind = await api.indicadores();
    const fijar = (id, valor) => {
      const el = document.getElementById(id);
      if (el) el.textContent = valor;
    };
    fijar('indicador-total', ind.total);
    ESTADOS.forEach((e) => fijar(`indicador-${e}`, (ind.por_estado && ind.por_estado[e]) || 0));
    fijar('indicador-criticas', (ind.por_prioridad && ind.por_prioridad.critica) || 0);
  } catch (error) {
    mostrarAviso('aviso-dashboard', `No se pudieron cargar los indicadores: ${error.message}`);
  }
}

/** Lee los filtros del formulario (RF08). */
function filtrosActuales() {
  return {
    q: $('#filtro-busqueda').value.trim(),
    prioridad: $('#filtro-prioridad').value,
    estado: $('#filtro-estado').value,
    responsable_id: $('#filtro-responsable').value,
  };
}

/** RF04 y RF08 — Listado con filtros aplicados. */
async function cargarListado() {
  const cuerpo = $('#cuerpo-tabla');
  const vacio = $('#estado-vacio');
  const contador = $('#contador-resultados');
  const tabla = $('#tabla-incidencias');

  ocultarAviso('aviso-dashboard');
  cuerpo.innerHTML = '<tr><td colspan="7" class="texto-suave">Cargando…</td></tr>';

  try {
    const lista = await api.incidencias(filtrosActuales());

    contador.textContent = lista.length ? `(${lista.length})` : '';
    vacio.classList.toggle('oculto', lista.length > 0);
    tabla.classList.toggle('oculto', lista.length === 0);

    cuerpo.innerHTML = lista.map(filaIncidencia).join('');
    conectarBotonesEliminar();
  } catch (error) {
    cuerpo.innerHTML = '';
    tabla.classList.add('oculto');
    mostrarAviso('aviso-dashboard', `No se pudo cargar el listado: ${error.message}`);
  }
}

function filaIncidencia(i) {
  const responsable = nombreResponsable(i.responsable_id);
  // Regla 6: el botón de eliminar solo existe para administradores.
  const acciones = sesion.esAdmin()
    ? `<button type="button" class="boton boton--secundario boton--pequeno"
               data-test="btn-eliminar-${i.id}" data-eliminar="${i.id}">Eliminar</button>`
    : '';

  return `
    <tr data-test="fila-incidencia" data-id="${i.id}">
      <td class="tabla__id">${i.id}</td>
      <td>
        <a class="tabla__titulo" href="incidencia.html?id=${i.id}"
           data-test="enlace-incidencia-${i.id}">${escaparHtml(i.titulo)}</a>
      </td>
      <td>${distintivo('prioridad', i.prioridad)}</td>
      <td>${distintivo('estado', i.estado)}</td>
      <td class="columna-opcional">${responsable ? escaparHtml(responsable) : '<span class="texto-suave">Sin asignar</span>'}</td>
      <td class="columna-opcional texto-suave">${escaparHtml(i.fecha_registro)}</td>
      <td><div class="tabla__acciones">${acciones}</div></td>
    </tr>`;
}

/**
 * Confirmación en dos pasos, sin usar confirm() del navegador:
 * el primer clic pide confirmación y el segundo elimina.
 * Evita diálogos nativos, que son frágiles en Selenium.
 */
function conectarBotonesEliminar() {
  $$('[data-eliminar]').forEach((boton) => {
    boton.addEventListener('click', async () => {
      const id = boton.dataset.eliminar;

      if (boton.dataset.confirmando !== '1') {
        boton.dataset.confirmando = '1';
        boton.textContent = '¿Confirmar?';
        boton.classList.remove('boton--secundario');
        boton.classList.add('boton--peligro');
        setTimeout(() => {
          if (!boton.isConnected || boton.dataset.confirmando !== '1') return;
          boton.dataset.confirmando = '0';
          boton.textContent = 'Eliminar';
          boton.classList.add('boton--secundario');
          boton.classList.remove('boton--peligro');
        }, 4000);
        return;
      }

      boton.disabled = true;
      try {
        await api.eliminarIncidencia(id);
        await Promise.all([cargarIndicadores(), cargarListado()]);
        mostrarAviso('aviso-dashboard', `Incidencia #${id} eliminada correctamente.`, 'exito');
      } catch (error) {
        boton.disabled = false;
        mostrarAviso('aviso-dashboard', error.message);
      }
    });
  });
}

// ===========================================================================
//  incidencia.html — T-14
// ===========================================================================

/** Incidencia cargada en modo edición. null en modo creación. */
let _incidencia = null;

async function iniciarIncidencia() {
  if (!exigirSesion()) return;
  montarBarra();

  // Conectar los manejadores antes de cualquier espera (ver nota en iniciarPanel).
  $('#form-incidencia').addEventListener('submit', guardarIncidencia);
  $('#btn-reabrir').addEventListener('click', reabrirIncidencia);
  $('#btn-eliminar').addEventListener('click', eliminarDesdeDetalle);

  llenarSelect($('#campo-prioridad'), PRIORIDADES, ETIQUETAS.prioridad);
  llenarSelect($('#campo-estado'), ESTADOS, ETIQUETAS.estado);

  const id = parametroUrl('id');

  // En modo creacion los valores por defecto (fecha de hoy, prioridad) se
  // aplican de inmediato, sin esperar a la red: asi el formulario esta
  // completo desde el primer instante y un envio rapido no falla por un
  // campo que la aplicacion iba a rellenar sola.
  if (!id) modoCreacion();

  await cargarUsuarios();
  llenarSelectUsuarios($('#campo-responsable'));

  if (id) await modoEdicion(id);
}

/** RF03 — Alta de una incidencia nueva. */
function modoCreacion() {
  _incidencia = null;
  $('#titulo-pagina').textContent = 'Nueva incidencia';
  $('#subtitulo-pagina').textContent = 'Registra un nuevo problema técnico.';
  $('#btn-guardar').textContent = 'Crear incidencia';
  $('#campo-fecha-registro').value = hoyISO();
  $('#campo-prioridad').value = 'media';
}

/** RF05, RF06, RF07 y RF09 — Edición de una incidencia existente. */
async function modoEdicion(id) {
  try {
    _incidencia = await api.incidencia(id);
  } catch (error) {
    mostrarAviso('aviso-incidencia', error.message);
    $('#form-incidencia').classList.add('oculto');
    return;
  }

  $('#titulo-pagina').textContent = `Incidencia #${_incidencia.id}`;
  $('#subtitulo-pagina').textContent = `Registrada el ${_incidencia.fecha_registro}.`;
  $('#btn-guardar').textContent = 'Guardar cambios';

  $('#bloque-estado').classList.remove('oculto');
  $('#bloque-fecha-resolucion').classList.remove('oculto');
  $('#panel-historial').classList.remove('oculto');

  $('#campo-titulo').value = _incidencia.titulo;
  $('#campo-descripcion').value = _incidencia.descripcion || '';
  $('#campo-prioridad').value = _incidencia.prioridad;
  $('#campo-estado').value = _incidencia.estado;
  $('#campo-fecha-registro').value = _incidencia.fecha_registro;
  $('#campo-fecha-resolucion').value = _incidencia.fecha_resolucion || '';
  $('#campo-responsable').value = _incidencia.responsable_id ? String(_incidencia.responsable_id) : '';

  // Regla 6: eliminar solo para administradores.
  $('#btn-eliminar').classList.toggle('oculto', !sesion.esAdmin());

  aplicarBloqueoPorCierre();
  await cargarHistorial(_incidencia.id);
}

/** Regla 3: una incidencia cerrada no se modifica hasta reabrirla. */
function aplicarBloqueoPorCierre() {
  const cerrada = Boolean(_incidencia && _incidencia.estado === 'cerrada');

  $('#aviso-cerrada').classList.toggle('visible', cerrada);
  $('#btn-reabrir').classList.toggle('oculto', !cerrada);
  $('#btn-guardar').classList.toggle('oculto', cerrada);

  ['#campo-titulo', '#campo-descripcion', '#campo-prioridad', '#campo-estado',
   '#campo-fecha-registro', '#campo-fecha-resolucion', '#campo-responsable']
    .forEach((selector) => {
      const campo = $(selector);
      if (campo) campo.disabled = cerrada;
    });
}

/** Validación de formulario previa al envío. */
function validarFormulario() {
  limpiarErrores($('#form-incidencia'));
  let valido = true;

  const titulo = $('#campo-titulo').value.trim();
  const prioridad = $('#campo-prioridad').value;
  const fechaRegistro = $('#campo-fecha-registro').value;
  const fechaResolucion = $('#campo-fecha-resolucion').value;

  // Regla 1
  if (!titulo) {
    marcarError('campo-titulo', 'El título de la incidencia es obligatorio.');
    valido = false;
  }
  // Regla 2
  if (!PRIORIDADES.includes(prioridad)) {
    marcarError('campo-prioridad', 'Selecciona una prioridad válida.');
    valido = false;
  }
  if (!fechaRegistro) {
    marcarError('campo-fecha-registro', 'Indica la fecha de registro.');
    valido = false;
  }
  // Regla 5
  if (fechaResolucion && fechaRegistro && fechaResolucion < fechaRegistro) {
    marcarError('campo-fecha-resolucion', 'No puede ser anterior a la fecha de registro.');
    valido = false;
  }

  if (!valido) enfocarPrimerError($('#form-incidencia'));
  return valido;
}

async function guardarIncidencia(evento) {
  evento.preventDefault();
  ocultarAviso('aviso-incidencia');
  if (!validarFormulario()) return;

  const boton = $('#btn-guardar');
  const texto = boton.textContent;
  const responsable = $('#campo-responsable').value;

  const datos = {
    titulo: $('#campo-titulo').value.trim(),
    descripcion: $('#campo-descripcion').value.trim(),
    prioridad: $('#campo-prioridad').value,
    fecha_registro: $('#campo-fecha-registro').value,
    fecha_resolucion: $('#campo-fecha-resolucion').value || null,
    responsable_id: responsable ? Number(responsable) : null,
  };

  ocupado(boton, true, texto);
  try {
    if (_incidencia) {
      datos.estado = $('#campo-estado').value;
      _incidencia = await api.actualizarIncidencia(_incidencia.id, datos);
      aplicarBloqueoPorCierre();
      await cargarHistorial(_incidencia.id);
      mostrarAviso('aviso-incidencia', 'Cambios guardados correctamente.', 'exito');
    } else {
      const creada = await api.crearIncidencia(datos);
      window.location.href = `incidencia.html?id=${creada.id}`;
      return;
    }
  } catch (error) {
    // Un 422 del servidor se muestra junto al campo cuando se puede identificar.
    if (error.status === 422 && /t[íi]tulo/i.test(error.message)) {
      marcarError('campo-titulo', error.message);
      enfocarPrimerError($('#form-incidencia'));
    } else if (error.status === 422 && /fecha/i.test(error.message)) {
      marcarError('campo-fecha-resolucion', error.message);
      enfocarPrimerError($('#form-incidencia'));
    } else {
      mostrarAviso('aviso-incidencia', error.message);
    }
  } finally {
    ocupado(boton, false, texto);
  }
}

/** RF07 — Reapertura de una incidencia cerrada. */
async function reabrirIncidencia() {
  const boton = $('#btn-reabrir');
  const texto = boton.textContent;
  ocultarAviso('aviso-incidencia');

  ocupado(boton, true, texto);
  try {
    _incidencia = await api.actualizarIncidencia(_incidencia.id, { reabrir: true });
    $('#campo-estado').value = _incidencia.estado;
    aplicarBloqueoPorCierre();
    await cargarHistorial(_incidencia.id);
    mostrarAviso('aviso-incidencia', 'La incidencia se reabrió y vuelve a estar pendiente.', 'exito');
  } catch (error) {
    mostrarAviso('aviso-incidencia', error.message);
  } finally {
    ocupado(boton, false, texto);
  }
}

/** Regla 6 — Eliminación desde el detalle, solo administradores. */
async function eliminarDesdeDetalle() {
  const boton = $('#btn-eliminar');

  if (boton.dataset.confirmando !== '1') {
    boton.dataset.confirmando = '1';
    boton.textContent = '¿Confirmar eliminación?';
    setTimeout(() => {
      if (boton.dataset.confirmando !== '1') return;
      boton.dataset.confirmando = '0';
      boton.textContent = 'Eliminar';
    }, 4000);
    return;
  }

  boton.disabled = true;
  try {
    await api.eliminarIncidencia(_incidencia.id);
    window.location.href = 'dashboard.html';
  } catch (error) {
    boton.disabled = false;
    boton.dataset.confirmando = '0';
    boton.textContent = 'Eliminar';
    mostrarAviso('aviso-incidencia', error.message);
  }
}

/** RF09 — Historial de cambios de la incidencia. */
async function cargarHistorial(id) {
  const lista = $('#historial');
  const vacio = $('#historial-vacio');

  try {
    const cambios = await api.historial(id);

    vacio.classList.toggle('oculto', cambios.length > 0);
    lista.innerHTML = cambios
      .slice()
      .reverse()
      .map((c) => `
        <li class="historial__item" data-test="historial-item">
          <span class="historial__fecha">${escaparHtml(c.fecha)}</span>
          <span class="historial__cambio">
            <strong>${escaparHtml(c.campo)}</strong>:
            <code>${escaparHtml(c.valor_anterior) || '—'}</code> →
            <code>${escaparHtml(c.valor_nuevo) || '—'}</code>
            <span class="texto-suave">· ${escaparHtml(nombreResponsable(c.usuario_id) || 'Sistema')}</span>
          </span>
        </li>`)
      .join('');
  } catch (error) {
    lista.innerHTML = '';
    vacio.classList.remove('oculto');
    vacio.textContent = `No se pudo cargar el historial: ${error.message}`;
  }
}
