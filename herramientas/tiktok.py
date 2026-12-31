# Mira si un enlace de TikTok está bien escrito y de qué mes es:  python3 herramientas/tiktok.py URL [URL ...]
# No pregunta nada a TikTok. Su robots.txt pide a los asistentes automáticos que no lean sus páginas, y su servicio para insertar
# vídeos (oEmbed) contesta lo mismo exista o no el vídeo, así que no sirve para comprobarlo.
# Lo que cuenta como prueba: que el enlace salga tal cual, letra por letra, en un resultado del buscador.
import sys,re,time
URL=re.compile(r'https://www\.tiktok\.com/@[\w.\-]{1,40}/(video|photo)/(\d{15,21})')
def mira(u):
    m=URL.fullmatch(u.split('?')[0])
    if not m: return None
    t=int(m[2])>>32 # el número del vídeo lleva dentro la fecha
    return time.strftime('%Y-%m',time.gmtime(t)) if 1.47e9<t<time.time()+86400 else None
if __name__=='__main__':
    for u in sys.argv[1:]: print(mira(u) or 'MAL ESCRITO',u.split('?')[0][:120])
