/* ============================================================
   DETALLE PÚBLICO DE UNA OPORTUNIDAD
   ------------------------------------------------------------
   Muestra lo que la especificación exige en el detalle: descripción
   completa, quién organiza, fechas y lugar, cupos y costo, qué incluye,
   requisitos y condiciones, y el plazo para postular.

   Cualquier persona puede leerlo sin cuenta. El botón Postular lleva a
   iniciar sesión o a crear la ficha, nunca a un formulario directo.
   ============================================================ */

EU.alEstarListo(function () {
  'use strict';

  var esc = EU.util.esc;
  var contenedor = document.getElementById('detalle');
  var id = EU.util.parametro('id');
  var o = id ? EU.repo.oportunidades.obtener(id) : null;

  /* Se abre si sale en el tablero o si se comparte por enlace (oculta). */
  var infoEstado = o && EU.estados.oportunidadInfo[o.estado];
  /* ---------- Para Google (26-nov) ----------
     Título, descripción, dirección canónica y datos de evento, armados
     con la oportunidad. Se marca "noindex" lo que no debe aparecer en el
     buscador: lo que no existe, lo que se reparte solo por enlace
     (oculta) y todo mientras el sitio diga que sus datos son de ejemplo
     (EU.marca.datosDeEjemplo, la misma bandera del aviso amarillo). */
  function meta(nombre, valor, esPropiedad) {
    var atributo = esPropiedad ? 'property' : 'name';
    var m = document.querySelector('meta[' + atributo + '="' + nombre + '"]');
    if (!m) {
      m = document.createElement('meta');
      m.setAttribute(atributo, nombre);
      document.head.appendChild(m);
    }
    m.setAttribute('content', valor);
  }
  var indexable = !!(o && infoEstado && infoEstado.publica && !EU.marca.datosDeEjemplo);
  if (!indexable) meta('robots', 'noindex');

  if (!o || !infoEstado || !(infoEstado.publica || infoEstado.porEnlace)) {
    contenedor.innerHTML =
      '<div class="sin-resultados"><h1>No encontramos esa oportunidad</h1>' +
      '<p>Puede que el enlace esté vencido o que la publicación se haya retirado.</p>' +
      '<p><a class="boton" href="oportunidades.html">Ver las oportunidades abiertas</a></p></div>';
    return;
  }

  EU.ui.titulo(o.nombre);
  (function () {
    var url = 'https://equipouni.cl/oportunidad.html?id=' + encodeURIComponent(o.id);
    var lugarTexto = EU.territorio.nombreComuna(o.comuna);
    var resumen = String(o.descripcion || '').replace(/\s+/g, ' ').trim();
    if (resumen.length > 155) resumen = resumen.slice(0, 152).replace(/\s+\S*$/, '') + '…';
    var descripcion = resumen ||
      (EU.catalogo.nombreTipo(o.tipo) + ' en ' + lugarTexto + '. Revisa fechas, cupos y cómo postular.');
    meta('description', descripcion);
    meta('og:title', o.nombre + ' | ' + EU.marca.nombre, true);
    meta('og:description', descripcion, true);
    meta('og:url', url, true);
    meta('og:type', 'website', true);
    var imagen = EU.util.urlImagen(o, '1200x0');
    if (imagen) meta('og:image', /^https?:/.test(imagen) ? imagen : 'https://equipouni.cl/' + imagen.replace(/^\//, ''), true);
    var canon = document.querySelector('link[rel="canonical"]');
    if (!canon) { canon = document.createElement('link'); canon.rel = 'canonical'; document.head.appendChild(canon); }
    canon.href = url;

    if (!indexable) return;
    var evento = {
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: o.nombre,
      description: resumen,
      startDate: o.fechaInicio,
      endDate: o.fechaTermino || o.fechaInicio,
      eventStatus: o.estado === 'cancelada'
        ? 'https://schema.org/EventCancelled' : 'https://schema.org/EventScheduled',
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      location: {
        '@type': 'Place',
        name: o.lugar || o.direccion || lugarTexto,
        address: {
          '@type': 'PostalAddress',
          streetAddress: o.direccion || '',
          addressLocality: lugarTexto,
          addressCountry: 'CL'
        }
      },
      organizer: { '@type': 'Organization', name: o.organizacion || EU.marca.nombre },
      url: url
    };
    if (imagen) evento.image = [/^https?:/.test(imagen) ? imagen : 'https://equipouni.cl/' + imagen.replace(/^\//, '')];
    var s = document.createElement('script');
    s.type = 'application/ld+json';
    s.textContent = JSON.stringify(evento);
    document.head.appendChild(s);
  })();

  var abierta = EU.estados.recibePostulaciones(o);
  var e = EU.ui.etiquetaEstado(o);
  var comuna = EU.territorio.nombreComuna(o.comuna);

  function lista(items) {
    if (!items || !items.length) return '';
    return '<ul class="lista-simple">' + items.map(function (x) {
      return '<li>' + esc(x) + '</li>';
    }).join('') + '</ul>';
  }

  /* La descripción respeta cómo la escribió el equipo (pedido del
     24-nov): una línea en blanco separa párrafos y un salto simple queda
     como salto de línea. Antes todo salía en un solo bloque corrido. */
  function parrafos(texto) {
    var bloques = String(texto || '').replace(/\r/g, '').split(/\n\s*\n/);
    return bloques.map(function (b) { return b.trim(); }).filter(Boolean).map(function (b) {
      return '<p>' + esc(b).split('\n').join('<br>') + '</p>';
    }).join('');
  }

  var rubros = (o.rubrosBuscados || []).map(function (r) { return EU.catalogo.nombre(r); });
  var subrubros = (o.subrubrosBuscados || []).map(function (s) { return EU.catalogo.nombre(s); });
  var avisos = EU.catalogo.avisos((o.rubrosBuscados || []).concat(o.subrubrosBuscados || []));

  var seccionPerfil = '';
  if (rubros.length) {
    seccionPerfil =
      '<section class="seccion-detalle"><h2>A quién buscan</h2>' +
      '<p>Rubros: <strong>' + esc(rubros.join(', ')) + '</strong>.' +
      (subrubros.length ? ' Con prioridad para ' + esc(subrubros.join(', ').toLowerCase()) + '.' : '') +
      '</p>' +
      avisos.map(function (a) { return '<p class="aviso-categoria">' + esc(a) + '</p>'; }).join('') +
      '</section>';
  }

  var seccionRequisitos = '';
  if ((o.requisitos || []).length) {
    seccionRequisitos =
      '<section class="seccion-detalle"><h2>Requisitos</h2>' + lista(o.requisitos) + '</section>';
  }

  var condiciones = [];
  if (o.plazoPago) condiciones.push(['Pago', o.plazoPago]);
  if (o.asistencia) condiciones.push(['Asistencia', o.asistencia]);
  if (o.cancelacion) condiciones.push(['Cancelación', o.cancelacion]);

  /* Si el evento se suspendió, eso es lo primero que hay que decir, y con
     el motivo si lo escribieron. Antes la página se veía igual que una
     cerrada por fecha ("ya no recibe postulaciones"), que es engañoso:
     una cerró su plazo y la otra no va a ocurrir. */
  var avisoSuspendido = o.estado === 'cancelada'
    ? '<div class="aviso-suspendido"><strong>Este evento se suspendió.</strong>' +
      '<p>' + (o.motivoCancelacion ? esc(o.motivoCancelacion) + ' ' : '') +
      'Si postulaste, te avisamos por correo.</p></div>'
    : '';

  /* El botón lleva a postular.html, que exige sesión: quien no la tenga pasa
     por iniciar sesión y vuelve acá. No hace falta comprobarlo dos veces. */
  var botonPostular = abierta
    ? '<a class="boton boton--grande" href="postular.html?id=' +
      encodeURIComponent(o.id) + '">Postular</a>' +
      '<p class="nota">Para postular necesitas una cuenta con tu ficha al día. ' +
      'Crearla toma unos cinco minutos y sirve para todas las oportunidades.</p>'
    : '<p class="nota">Esta oportunidad ya no recibe postulaciones.</p>';

  contenedor.innerHTML =
    '<p class="migas"><a href="oportunidades.html">Oportunidades</a> / ' + esc(o.nombre) + '</p>' +

    '<div class="detalle">' +
      '<article>' +
        '<p class="fila-etiquetas">' +
          '<span class="estado estado--' + e.clase + '">' + e.texto + '</span>' +
          '<span class="tipo">' + esc(EU.catalogo.nombreTipo(o.tipo)) + '</span>' +
        '</p>' +
        '<h1>' + esc(o.nombre) + '</h1>' +
        '<p class="oportunidad__organiza">Organiza ' + esc(o.organizacion) + '</p>' +

        avisoSuspendido +

        '<img class="detalle__foto" src="' + esc(EU.util.urlImagen(o, '1200x0')) + '" alt="' +
          esc(o.imagenAlt) + '" width="1400" height="600" decoding="async">' +

        '<section class="seccion-detalle"><h2>De qué se trata</h2>' +
          parrafos(o.descripcion) + '</section>' +

        seccionPerfil +

        '<section class="seccion-detalle"><h2>Qué incluye el espacio</h2>' +
          lista(o.queIncluye) +
          ((o.queNoIncluye || []).length
            ? '<p>No incluye: ' + esc(o.queNoIncluye.join(', ').toLowerCase()) + '.</p>'
            : '') +
        '</section>' +

        seccionRequisitos +

        (condiciones.length
          ? '<section class="seccion-detalle"><h2>Condiciones</h2><ul class="lista-datos">' +
            condiciones.map(function (c) {
              return '<li><b>' + esc(c[0]) + '</b><span>' + esc(c[1]) + '</span></li>';
            }).join('') + '</ul></section>'
          : '') +
      '</article>' +

      '<aside class="ficha-lateral" aria-label="Resumen y postulación">' +
        '<h2>' + (abierta ? 'Postulaciones abiertas' : 'Postulaciones cerradas') + '</h2>' +
        '<dl class="datos">' +
          '<div><dt>Cuándo</dt><dd>' + EU.util.rangoFechas(o.fechaInicio, o.fechaTermino) +
            (o.horario ? ', ' + esc(o.horario) : '') + '</dd></div>' +
          '<div><dt>Dónde</dt><dd>' + esc(o.direccion) + ', ' + esc(comuna) + '</dd></div>' +
          '<div><dt>Participación</dt><dd>' + EU.util.pesos(o.valor) + '</dd></div>' +
          '<div><dt>Cupos</dt><dd>' + o.cuposDisponibles + ' disponibles de ' + o.cupos + '</dd></div>' +
          '<div><dt>Cierre</dt><dd>' + EU.util.diaConAno(o.cierrePostulacion) + '</dd></div>' +
        '</dl>' +
        '<p class="plazo' + (e.clase === 'pronto' ? ' plazo--urgente' : '') + '" style="margin-top:.8rem">' +
          esc(EU.util.textoPlazo(o.cierrePostulacion)) + '</p>' +
        botonPostular +
      '</aside>' +
    '</div>';
});
