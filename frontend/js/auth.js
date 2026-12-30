/**
 * auth.js — Lógica de la pantalla de acceso (index.html).
 *
 * Cubre RF01 (registro de usuarios) y RF02 (autenticación).
 * Depende de api.js (red) y ui.js (DOM). Aquí no se usa fetch().
 *
 * Responsable: Mateo (Frontend)
 */

(() => {
  'use strict';

  // -------------------------------------------------------------------------
  // Pestañas
  // -------------------------------------------------------------------------

  const pestanaLogin = $('#pestana-login');
  const pestanaRegistro = $('#pestana-registro');
  const panelLogin = $('#panel-login');
  const panelRegistro = $('#panel-registro');

  function activarPestana(destino) {
    const esLogin = destino === 'login';

    pestanaLogin.setAttribute('aria-selected', String(esLogin));
    pestanaRegistro.setAttribute('aria-selected', String(!esLogin));
    panelLogin.classList.toggle('oculto', !esLogin);
    panelRegistro.classList.toggle('oculto', esLogin);

    ocultarAviso('aviso-login');
    ocultarAviso('aviso-registro');
  }

  pestanaLogin.addEventListener('click', () => activarPestana('login'));
  pestanaRegistro.addEventListener('click', () => activarPestana('registro'));

  // -------------------------------------------------------------------------
  // RF02 — Iniciar sesión
  // -------------------------------------------------------------------------

  const formLogin = $('#form-login');
  const btnLogin = $('#btn-login');
  const TEXTO_LOGIN = btnLogin.textContent;

  formLogin.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    limpiarErrores(formLogin);
    ocultarAviso('aviso-login');

    const email = $('#login-email').value.trim();
    const password = $('#login-password').value;

    let valido = true;
    if (!email) {
      marcarError('login-email', 'Ingresa tu correo electrónico.');
      valido = false;
    } else if (!EMAIL_VALIDO.test(email)) {
      marcarError('login-email', 'El correo no tiene un formato válido.');
      valido = false;
    }
    if (!password) {
      marcarError('login-password', 'Ingresa tu contraseña.');
      valido = false;
    }
    if (!valido) {
      enfocarPrimerError(formLogin);
      return;
    }

    ocupado(btnLogin, true, TEXTO_LOGIN);
    try {
      await api.iniciarSesion({ email, password });
      window.location.href = 'dashboard.html';
    } catch (error) {
      if (error.status === 401) {
        mostrarAviso('aviso-login', 'Correo o contraseña incorrectos.');
        $('#login-password').value = '';
        $('#login-password').focus();
      } else {
        mostrarAviso('aviso-login', error.message);
      }
    } finally {
      ocupado(btnLogin, false, TEXTO_LOGIN);
    }
  });

  // -------------------------------------------------------------------------
  // RF01 — Registrar usuario
  // -------------------------------------------------------------------------

  const formRegistro = $('#form-registro');
  const btnRegistro = $('#btn-registro');
  const TEXTO_REGISTRO = btnRegistro.textContent;

  formRegistro.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    limpiarErrores(formRegistro);
    ocultarAviso('aviso-registro');

    const nombre = $('#registro-nombre').value.trim();
    const email = $('#registro-email').value.trim();
    const password = $('#registro-password').value;

    let valido = true;
    if (!nombre) {
      marcarError('registro-nombre', 'Ingresa tu nombre completo.');
      valido = false;
    }
    if (!email) {
      marcarError('registro-email', 'Ingresa tu correo electrónico.');
      valido = false;
    } else if (!EMAIL_VALIDO.test(email)) {
      marcarError('registro-email', 'El correo no tiene un formato válido.');
      valido = false;
    }
    if (!password) {
      marcarError('registro-password', 'Ingresa una contraseña.');
      valido = false;
    } else if (password.length < 6) {
      marcarError('registro-password', 'La contraseña debe tener al menos 6 caracteres.');
      valido = false;
    }
    if (!valido) {
      enfocarPrimerError(formRegistro);
      return;
    }

    ocupado(btnRegistro, true, TEXTO_REGISTRO);
    try {
      await api.registrar({ nombre, email, password, rol: 'usuario' });

      formRegistro.reset();
      activarPestana('login');
      $('#login-email').value = email;
      $('#login-password').focus();
      mostrarAviso('aviso-login', 'Cuenta creada correctamente. Ya puedes iniciar sesión.', 'exito');
    } catch (error) {
      if (error.status === 409) {
        marcarError('registro-email', 'Ya existe una cuenta con ese correo.');
        enfocarPrimerError(formRegistro);
      } else {
        mostrarAviso('aviso-registro', error.message);
      }
    } finally {
      ocupado(btnRegistro, false, TEXTO_REGISTRO);
    }
  });

  // -------------------------------------------------------------------------
  // Si ya hay sesión activa, no mostrar el login
  // -------------------------------------------------------------------------

  if (sesion.activa()) {
    window.location.href = 'dashboard.html';
  }
})();
