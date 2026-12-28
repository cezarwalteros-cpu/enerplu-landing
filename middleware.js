// E-08 (cesar 2026-11-15 8:02 pm, "listo de 3"): reparto en el servidor, sin redirección ni código extra en el celular.
// Un tercio ve la página de siempre (A), un tercio /pro (B) y un tercio /nueva (C), venga de donde venga:
// pedido.enerplu.com/ y /nueva, losgomosos.lat/ /products/* /collections/*. Fijo por persona con la cookie ep_e08 (30 días).
// ?ab8=A|B|C fuerza la variante (pruebas). Antes de INICIO no hace nada. Para apagarla: ACTIVA = false (o borrar este archivo).
const ACTIVA = true;
const INICIO = Date.parse('2026-11-16T05:00:00Z'); // 12:00 am Bogotá (cesar 15-11 11:03 pm)
// PAUSA (cesar 16-11 8:13 am, "por dos horas dejemos todo el trafico a la pagina de siempre"): desde 8:15 am Bogotá hasta que cesar diga ("depende, me preguntas")
// todos ven la página de siempre, sin tocar cookies ni contar en la prueba. Para volver a la prueba: PAUSA[1] = ahora.
const PAUSA = [Date.parse('2026-11-16T13:15:00Z'), Date.parse('2099-01-01T00:00:00Z')];
const DESTINO = { A: '/siempre', B: '/pro', C: '/nueva' };
const HOSTS = ['pedido.enerplu.com', 'losgomosos.lat', 'www.losgomosos.lat'];

// pedido.enerplu.com APAGADO (cesar 23-dic 9:15 am, "desactiva pedido.enerplu.com"): toda ruta de ese dominio responde 404 en blanco.
// Para volver a prenderlo: APAGADOS = [].
const APAGADOS = ['pedido.enerplu.com', 'www.pedido.enerplu.com'];
const RUTAS_AB = ['/', '/nueva', '/propuesta'];

export const config = { matcher: ['/:path*'] };

const sigue = () => new Response(null, { headers: { 'x-middleware-next': '1' } });

export default function middleware(request) {
  try {
    const url = new URL(request.url);
    const host = url.hostname;
    // cesar 28-dic: las guías PDF de regalo siguen abiertas en pedido.enerplu.com (los clientes tienen ese enlace).
    if (APAGADOS.includes(host) && (url.pathname === '/guias' || url.pathname.startsWith('/guias/'))) return sigue();
    if (APAGADOS.includes(host)) {
      return new Response('Página no disponible', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
    }
    // Antes el matcher solo cubría estas rutas; el resto sigue igual que siempre.
    if (!RUTAS_AB.includes(url.pathname) && !url.pathname.startsWith('/products/') && !url.pathname.startsWith('/collections/')) return sigue();
    // drhercules.lat (cesar 23-dic): dominio limpio que muestra en la raíz la misma página de tiendavital.lat/vital (/siempre, con Navidad), sin redirección.
    // En vistas previas se prueba con ?drh=1.
    if (url.pathname === '/' && (host === 'drhercules.lat' || host === 'www.drhercules.lat' || (host.endsWith('.vercel.app') && url.searchParams.get('drh') === '1'))) {
      return new Response(null, { headers: { 'x-middleware-rewrite': new URL('/siempre' + url.search, url).toString() } });
    }
    if (!ACTIVA) return sigue();
    const prueba = host.endsWith('.vercel.app');           // vistas previas: solo con ?ab8=
    if (!prueba && !HOSTS.includes(host)) return sigue();
    const forzada = (url.searchParams.get('ab8') || '').toUpperCase();
    if (!DESTINO[forzada] && (prueba || Date.now() < INICIO)) return sigue();
    const t = Date.now();
    if (!DESTINO[forzada] && t >= PAUSA[0] && t < PAUSA[1]) {
      return new Response(null, { headers: { 'x-middleware-rewrite': new URL('/siempre' + url.search, url).toString() } });
    }
    const ck = (request.headers.get('cookie') || '').match(/(?:^|;\s*)ep_e08=([ABC])/);
    const v = DESTINO[forzada] ? forzada : (ck ? ck[1] : 'ABC'[Math.floor(Math.random() * 3)]);
    const destino = new URL(DESTINO[v] + url.search, url);
    const h = new Headers({ 'x-middleware-rewrite': destino.toString() });
    if (!ck || ck[1] !== v) h.append('set-cookie', `ep_e08=${v}; Path=/; Max-Age=2592000; SameSite=Lax; Secure`);
    return new Response(null, { headers: h });
  } catch (e) {
    return sigue();
  }
}
