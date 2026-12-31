#!/usr/bin/env python3
"""Cuenta en unos pocos avisos de GitHub cómo ha ido la prueba: si compila, qué pasos van bien y qué dice cada fallo.
Uso: python3 ios/resultado.py CARPETA, con compila.txt y prueba.txt dentro."""
import os
import re
import sys

carpeta = sys.argv[1]


def lee(nombre):
    try:
        with open(os.path.join(carpeta, nombre), encoding='utf-8', errors='replace') as f:
            return f.read()
    except OSError:
        return ''


def avisa(titulo, texto):
    """GitHub enseña diez avisos por paso como mucho, y los signos % y los saltos de línea van cifrados."""
    def cifra(x):
        return x.replace('%', '%25').replace('\r', '').replace('\n', '%0A')
    print('::notice title=%s::%s' % (cifra(titulo).replace(':', '%3A').replace(',', '%2C'), cifra(texto[:3000])))


def sin_repetir(lista):
    return list(dict.fromkeys(lista))


compila, prueba = lee('compila.txt'), lee('prueba.txt')
movil = os.environ.get('MOVIL_ES', 'sin iPhone')

if 'TEST BUILD SUCCEEDED' not in compila:
    errores = sin_repetir(re.sub(r'^/.*?/ios/', 'ios/', x) for x in re.findall(r'^.*\berror: .*$', compila, re.M))
    avisa('iOS: no compila', '\n'.join(errores[:15]) or compila[-1500:] or 'No ha llegado a compilar')
    sys.exit()

avisos = sin_repetir(re.sub(r'^/.*?/ios/', 'ios/', x) for x in re.findall(r'^.*\.swift:\d+:\d+: warning: .*$', compila, re.M))
avisa('iOS: compila', '%s. Avisos de Swift: %d%s' % (movil, len(avisos), ''.join('\n' + a for a in avisos[:10])))

# Test Case '-[vAIralRadarUITests.Recorrido testAlgo]' passed (12.345 seconds).
pasos = re.findall(r"Test Case '-\[\S+ (\w+)\]' (passed|failed|skipped) \(([\d.]+) seconds\)", prueba)
# /ruta/Recorrido.swift:35: error: -[vAIralRadarUITests.Recorrido testAlgo] : XCTAssertTrue failed - lo que pasa
fallos = {}
for linea, paso, dice in re.findall(r'(?:\.swift|<unknown>):(\d+): error: -\[\S+ (\w+)\] : (.*)', prueba):
    fallos.setdefault(paso, []).append('línea %s: %s' % (linea, dice))

# El simulador a veces no arranca a tiempo: cada prueba que falla se repite una vez, y aquí se dice cuál ha necesitado repetirse
veces = {}
for p, como, s in pasos:
    veces.setdefault(p, []).append((como, round(float(s))))
bien = [p for p, v in veces.items() if v[-1][0] == 'passed']
tabla = '\n'.join('%s %s (%s s)%s' % ({'passed': 'bien', 'failed': 'MAL', 'skipped': 'saltada'}[v[-1][0]], p, v[-1][1], ', a la segunda' if len(v) > 1 and v[-1][0] == 'passed' else '') for p, v in veces.items())
avisa('iOS: %d de %d pruebas bien' % (len(bien), len(veces)), tabla or 'Las pruebas no han arrancado\n' + prueba[-1500:])
for paso, dicen in list(fallos.items())[:7]:
    avisa('iOS: falla ' + paso, '\n'.join(sin_repetir(dicen)))
