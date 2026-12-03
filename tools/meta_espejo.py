"""Pone (o quita con --quitar) la etiqueta de /js/meta-espejo.js al inicio del <head> de las páginas de ENERPLU
que cargan el píxel de Meta. Se puede correr las veces que sea. No toca el Kit íntimo ni /checkout
(checkout-ep.js carga su propio píxel). Uso: python3 tools/meta_espejo.py [--quitar]"""
import re, sys, pathlib
P = pathlib.Path(__file__).resolve().parent.parent / 'public'
TAG = '<script src="/js/meta-espejo.js"></script>'
SALTAR = {'bienestarintimo.html', 'pedido-intimo.html', 'checkout.html'}
quitar = '--quitar' in sys.argv
for f in sorted(P.glob('*.html')):
    s = f.read_text(encoding='utf-8')
    if f.name in SALTAR or 'connect.facebook.net/en_US/fbevents.js' not in s:
        continue
    limpio = s.replace(TAG + '\n', '').replace(TAG, '')
    nuevo = limpio if quitar else re.sub(r'(<head[^>]*>)', lambda m: m.group(1) + '\n' + TAG, limpio, count=1)
    if nuevo != s:
        f.write_text(nuevo, encoding='utf-8')
    print(('sin' if quitar else 'con'), 'espejo:', f.name, '' if TAG in nuevo or quitar else '(NO se pudo: falta <head>)')
