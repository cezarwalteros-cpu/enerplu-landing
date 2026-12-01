/* meta-espejo · copia por servidor de los eventos del píxel de Meta (cesar 2026-12-01)
   Va PRIMERO en el <head>, antes del código del píxel. Crea el mismo "fbq" de Meta y, a cada evento de la lista
   (visita, vio las ofertas, inició el formulario, EP_*), le pone un identificador y manda una copia a la función
   meta-evento del CRM, que la reenvía a Meta con el mismo identificador (Meta la cuenta una sola vez).
   La compra (Purchase) NO pasa por aquí: ya la envía el servidor al crear el pedido.
   Si algo falla, el píxel sigue funcionando igual que antes. Con ?ep_test=1 no envía nada.
   Prueba: ?ep_capi_test=TEST12345 (el código de "Probar eventos" del Administrador de eventos).
   Para apagarlo: quitar la etiqueta <script src="/js/meta-espejo.js"> de la página (o python3 tools/meta_espejo.py --quitar). */
(function (w, d) {
  if (w.fbq) return;
  var DESTINO = 'https://mqwscbpdozrdiqxofmod.supabase.co/functions/v1/meta-evento';
  var LISTA = /^(PageView|ViewContent|InitiateCheckout|AddToCart|PopupOpen|EP_[A-Za-z0-9_]{1,40})$/;
  var qs = w.location.search || '';
  var PRUEBA = (qs.match(/[?&]ep_capi_test=(TEST[0-9A-Za-z]{3,12})/) || [])[1] || '';
  var APAGADO = !PRUEBA && /[?&]ep_test=1/.test(qs);
  var cola = [], reloj = 0;

  function galleta(n) { try { var m = d.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return ''; } }
  function nuevoId() {
    try { if (w.crypto && w.crypto.randomUUID) return 'ep.' + w.crypto.randomUUID(); } catch (e) {}
    return 'ep.' + Date.now().toString(36) + '.' + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 8);
  }
  function soltar() {
    reloj = 0;
    var fbp = galleta('_fbp'), fbc = galleta('_fbc'), clic = (qs.match(/[?&]fbclid=([^&#]+)/) || [])[1];
    if (!fbc && clic) fbc = 'fb.1.' + Date.now() + '.' + clic;
    var url = w.location.href.split('#')[0].slice(0, 900);
    cola.splice(0).forEach(function (c) {
      try {
        var cuerpo = JSON.stringify({ n: c.n, id: c.id, d: c.d, ts: c.ts, u: url, fbp: fbp, fbc: fbc, t: PRUEBA || undefined });
        /* text/plain: petición simple, sin consulta previa del navegador */
        if (!(w.navigator.sendBeacon && w.navigator.sendBeacon(DESTINO, cuerpo))) {
          w.fetch(DESTINO, { method: 'POST', body: cuerpo, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(function () {});
        }
      } catch (e) {}
    });
  }
  /* Devuelve los argumentos del evento con identificador y deja la copia en cola. Nunca lanza error. */
  function espejo(a) {
    try {
      if (APAGADO || (a[0] !== 'track' && a[0] !== 'trackCustom') || !LISTA.test(a[1])) return a;
      var o = a[3] && typeof a[3] === 'object' ? a[3] : {};
      if (!o.eventID) { var o2 = {}; for (var k in o) o2[k] = o[k]; o2.eventID = nuevoId(); o = o2; }
      var datos = a[2] && typeof a[2] === 'object' ? a[2] : {};
      cola.push({ n: a[1], id: String(o.eventID), d: datos, ts: Date.now() });
      /* espera corta: el píxel crea la cookie _fbp al cargar y así la copia la lleva */
      if (!reloj) reloj = w.setTimeout(soltar, 1500);
      return [a[0], a[1], datos, o];
    } catch (e) { return a; }
  }
  w.addEventListener('pagehide', function () { if (cola.length) { w.clearTimeout(reloj); soltar(); } });

  /* Código base del píxel de Meta, igual al oficial, con la copia en medio. */
  var n = w.fbq = function () {
    var a = espejo(Array.prototype.slice.call(arguments));
    n.callMethod ? n.callMethod.apply(n, a) : n.queue.push(a);
  };
  if (!w._fbq) w._fbq = n;
  n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
  var t = d.createElement('script'); t.async = !0; t.src = 'https://connect.facebook.net/en_US/fbevents.js';
  var s = d.getElementsByTagName('script')[0]; s.parentNode.insertBefore(t, s);
})(window, document);
