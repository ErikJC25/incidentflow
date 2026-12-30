/**
 * ui.js — Auxiliares de interfaz compartidos por todas las pantallas.
 *
 * Responsabilidad única: manipular el DOM. No conoce la API ni las reglas
 * de negocio. Se carga siempre después de api.js y antes de la lógica
 * de cada página (RNF05: módulos con responsabilidades definidas).
 *
 * Responsable: Mateo (Frontend)
 */

/* eslint-disable no-unused-vars */

// ---------------------------------------------------------------------------
// Selección
// ---------------------------------------------------------------------------

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

// ---------------------------------------------------------------------------
// Validación visual de campos
// ---------------------------------------------------------------------------

/** Marca un campo como inválido y escribe el mensaje justo debajo. */
function marcarError(idCampo, mensaje) {
  const contenedor = document.querySelector(`[data-campo="${idCampo}"]`);
  if (!contenedor) return;
  contenedor.classList.add('campo--error');
  const parrafo = contenedor.querySelector('.campo__error');
  if (parrafo) parrafo.textContent = mensaje;
  const control = contenedor.querySelector('.campo__control');
  if (control) control.setAttribute('aria-invalid', 'true');
}

/** Limpia los errores de todos los campos de un contenedor. */
function limpiarErrores(raiz = document) {
  raiz.querySelectorAll('.campo--error').forEach((c) => {
    c.classList.remove('campo--error');
    const p = c.querySelector('.campo__error');
    if (p) p.textContent = '';
    const control = c.querySelector('.campo__control');
    if (control) control.removeAttribute('aria-invalid');
  });
}

/** Deja el foco en el primer campo con error, para no obligar a buscarlo. */
function enfocarPrimerError(raiz = document) {
  const control = raiz.querySelector('.campo--error .campo__control');
  if (control) control.focus();
}

// ---------------------------------------------------------------------------
// Avisos
// ---------------------------------------------------------------------------

function mostrarAviso(id, mensaje, tipo = 'error') {
  const aviso = document.getElementById(id);
  if (!aviso) return;
  aviso.textContent = mensaje;
  aviso.className = `aviso aviso--${tipo} visible`;
  aviso.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function ocultarAviso(id) {
  const aviso = document.getElementById(id);
  if (aviso) aviso.className = 'aviso';
}

// ---------------------------------------------------------------------------
// Botones
// ---------------------------------------------------------------------------

/** Deshabilita un botón mientras dura una operación y devuelve su texto. */
function ocupado(boton, estaOcupado, textoOriginal) {
  boton.disabled = estaOcupado;
  boton.textContent = estaOcupado ? 'Procesando…' : textoOriginal;
}

// ---------------------------------------------------------------------------
// Presentación de datos
// ---------------------------------------------------------------------------

/** Escapa texto que viene del servidor antes de insertarlo como HTML. */
function escaparHtml(valor) {
  if (valor === null || valor === undefined) return '';
  return String(valor)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Devuelve el HTML de un distintivo de prioridad o estado. */
function distintivo(tipo, valor) {
  if (!valor) return '<span class="texto-suave">—</span>';
  const texto = (ETIQUETAS[tipo] && ETIQUETAS[tipo][valor]) || valor;
  return `<span class="distintivo distintivo--${escaparHtml(valor)}" data-test="distintivo-${tipo}">${escaparHtml(texto)}</span>`;
}

/** Rellena un <select> conservando la opción vacía que ya tenga. */
function llenarSelect(select, valores, etiquetas = {}) {
  if (!select) return;
  const fijas = Array.from(select.options).filter((o) => o.value === '');
  select.innerHTML = '';
  fijas.forEach((o) => select.appendChild(o));
  valores.forEach((v) => {
    const opcion = document.createElement('option');
    opcion.value = v;
    opcion.textContent = etiquetas[v] || v;
    select.appendChild(opcion);
  });
}

/** Fecha de hoy en el formato YYYY-MM-DD que exige el contrato. */
function hoyISO() {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

/** Lee un parámetro de la barra de direcciones (por ejemplo ?id=3). */
function parametroUrl(nombre) {
  return new URLSearchParams(window.location.search).get(nombre);
}

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ---------------------------------------------------------------------------
// Barra superior (común a dashboard.html e incidencia.html)
// ---------------------------------------------------------------------------

function montarBarra() {
  const usuario = sesion.usuario();
  if (!usuario) return;

  const nombre = document.getElementById('usuario-nombre');
  const rol = document.getElementById('usuario-rol');
  if (nombre) nombre.textContent = usuario.nombre;
  if (rol) rol.textContent = ETIQUETAS.rol[usuario.rol] || usuario.rol;

  const salir = document.getElementById('btn-logout');
  if (salir) {
    salir.addEventListener('click', async () => {
      await api.cerrarSesion();
      window.location.href = 'index.html';
    });
  }
}
