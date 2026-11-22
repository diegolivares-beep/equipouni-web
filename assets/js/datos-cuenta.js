/* ============================================================
   DATOS DE LA CUENTA (pedido del cliente, 17-nov)
   ------------------------------------------------------------
   Tres formularios separados en Mi cuenta: nombre y teléfono, correo y
   contraseña. Van separados porque cada uno tiene su propia regla:

   - Nombre y teléfono se guardan al tiro, y el servidor los copia a la
     ficha (pb_hooks/cuenta.pb.js). El nombre devuelve a revisión una
     ficha ya validada; el teléfono no.
   - El correo no cambia hasta que la persona abre el enlace que le llega
     al correo nuevo (confirmar.html).
   - La contraseña pide la actual.
   ============================================================ */

EU.alEstarListo(function () {
  'use strict';
  if (!document.getElementById('datos-cuenta')) return;

  var usuario = EU.api.usuario() || {};
  var ficha = EU.sesion.ficha();

  function mensaje(form, texto, error) {
    var m = form.querySelector('.mensaje-form');
    m.className = 'mensaje-form' + (error ? ' mensaje-form--error' : '');
    m.textContent = texto;
  }

  function ocupado(form, si, texto) {
    var b = form.querySelector('button[type="submit"]');
    if (!b.dataset.texto) b.dataset.texto = b.textContent;
    b.disabled = si;
    b.textContent = si ? texto : b.dataset.texto;
  }

  /* ---------- Nombre y teléfono ---------- */

  var fDatos = document.getElementById('form-datos');
  fDatos.elements.nombre.value = usuario.nombre || (ficha && ficha.representante.nombre) || '';
  fDatos.elements.telefono.value = usuario.telefono || (ficha && ficha.representante.telefono) || '';

  fDatos.addEventListener('submit', function (e) {
    e.preventDefault();
    var nombre = fDatos.elements.nombre.value.trim();
    if (!nombre) { mensaje(fDatos, 'Escribe tu nombre.', true); fDatos.elements.nombre.focus(); return; }
    var tel = EU.util.telefono(fDatos.elements.telefono.value);
    if (!tel.ok) { mensaje(fDatos, tel.error, true); fDatos.elements.telefono.focus(); return; }
    fDatos.elements.telefono.value = tel.valor;

    var antes = EU.api.usuario() || {};
    if (nombre === (antes.nombre || '') && tel.valor === (antes.telefono || '')) {
      mensaje(fDatos, 'No hay cambios que guardar.');
      return;
    }
    var cambioNombre = nombre !== (antes.nombre || '');

    ocupado(fDatos, true, 'Guardando…');
    EU.api.actualizarMiCuenta({ nombre: nombre, telefono: tel.valor }).then(function () {
      ocupado(fDatos, false);
      var revision = cambioNombre && ficha &&
        (ficha.estado === 'validada' || ficha.estado === 'correccion');
      mensaje(fDatos, revision
        ? 'Guardado. Tu ficha volvió a revisión porque cambió el nombre; te avisamos por correo cuando esté lista.'
        : 'Guardado. También quedó así en tu ficha.');
      var saludo = document.getElementById('saludo');
      if (saludo) saludo.textContent = 'Hola, ' + nombre.split(' ')[0];
    }).catch(function (err) {
      ocupado(fDatos, false);
      mensaje(fDatos, err.message || 'No se pudo guardar.', true);
    });
  });

  /* ---------- Correo ---------- */

  var fCorreo = document.getElementById('form-correo');
  document.getElementById('correo-actual').textContent = usuario.email || '';

  fCorreo.addEventListener('submit', function (e) {
    e.preventDefault();
    var nuevo = fCorreo.elements.correo.value.trim().toLowerCase();
    if (!nuevo || !fCorreo.elements.correo.checkValidity()) {
      mensaje(fCorreo, 'Escribe un correo válido.', true);
      fCorreo.elements.correo.focus();
      return;
    }
    if (nuevo === String(usuario.email || '').toLowerCase()) {
      mensaje(fCorreo, 'Ese ya es tu correo.', true);
      return;
    }
    ocupado(fCorreo, true, 'Enviando…');
    EU.api.pedirCambioCorreo(nuevo).then(function () {
      ocupado(fCorreo, false);
      fCorreo.reset();
      mensaje(fCorreo, 'Te enviamos un enlace a ' + nuevo + '. Ábrelo para confirmar el cambio ' +
        '(vence en 30 minutos). Si no llega, revisa la carpeta de spam.');
    }).catch(function (err) {
      ocupado(fCorreo, false);
      mensaje(fCorreo, err.message || 'No se pudo enviar el enlace.', true);
    });
  });

  /* ---------- Contraseña ---------- */

  var fClave = document.getElementById('form-clave');

  fClave.addEventListener('submit', function (e) {
    e.preventDefault();
    var actual = fClave.elements.actual.value;
    var nueva = fClave.elements.nueva.value;
    if (!actual) { mensaje(fClave, 'Escribe tu contraseña actual.', true); fClave.elements.actual.focus(); return; }
    if (nueva.length < 8) { mensaje(fClave, 'La contraseña nueva debe tener al menos 8 caracteres.', true); fClave.elements.nueva.focus(); return; }
    if (nueva !== fClave.elements.repite.value) { mensaje(fClave, 'Las dos contraseñas nuevas no coinciden.', true); fClave.elements.repite.focus(); return; }
    if (nueva === actual) { mensaje(fClave, 'La contraseña nueva es igual a la actual.', true); return; }

    ocupado(fClave, true, 'Cambiando…');
    EU.api.cambiarClave(actual, nueva).then(function () {
      ocupado(fClave, false);
      fClave.reset();
      mensaje(fClave, 'Listo, tu contraseña cambió. Se cerró la sesión en los demás dispositivos.');
    }).catch(function (err) {
      ocupado(fClave, false);
      mensaje(fClave, err.message || 'No se pudo cambiar la contraseña.', true);
    });
  });
});
