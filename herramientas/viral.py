# Viralómetro: lee las cifras reales de los vídeos de TikTok de cada sitio y pone una nota de 0 a 100.
#   python3 herramientas/viral.py            no lee nada: deja las notas que hay y cuenta las cuentas que enseñan cada sitio sin nota
#   python3 herramientas/viral.py londres    lo mismo en londres.json, que nunca lleva notas: solo cuenta las cuentas
#   python3 herramientas/viral.py --cache F  recalcula las notas con las cifras ya leídas en el archivo F ({url: cifras})
#   python3 herramientas/viral.py --leer     lee TikTok (se puede unir a --cache F). SOLO si lo decide la persona dueña de la guía: el robots.txt de
#                                            TikTok pide a los asistentes automáticos que no lean sus páginas, así que un asistente no lo usa por su cuenta
#   python3 herramientas/viral.py --probar   solo hace las cuentas de prueba (no lee ni escribe nada)
#
# La pregunta no es «¿tiene un vídeo?» sino «¿la gente lo ve, quiere ir, y lo dice más de uno?». Cinco partes, cada una de 0 a 100:
#   ven      cuántas personas lo han visto, contando todos sus vídeos (escala logarítmica: 10.000 es 0, 5 millones es 100)
#   van      cuántas de cada cien lo guardan o lo mandan a alguien: es lo que hace quien piensa ir (0,6 % es 0, 5 % es 100)
#   salta    cuánto se sale de lo normal para esa cuenta: vistas frente a seguidores y me gusta frente a su media
#   varios   cuántas cuentas distintas y ajenas al sitio lo enseñan
#   ahora    lo reciente que es y a qué ritmo suma vistas
# Antes de contar se limpia:
#   · los anuncios (también si lo pone el texto: «publi») cuentan la mitad, y ningún vídeo cuenta más de 45 vistas por me gusta
#   · el vídeo de la propia cuenta del sitio cuenta algo más de la mitad
#   · un vídeo que enseña varios sitios (una lista) se reparte entre ellos
#   · con pocas vistas, los porcentajes se acercan a la media de todos: 3 guardados de 100 vistas no dicen nada
# Un solo vídeo no pasa de 74, por muy bueno que sea. «Viral» de verdad, en main(): nota de 70 o más, 400.000 vistas y dos cuentas ajenas.
# Las cifras van en un archivo aparte, datos/cifras-madrid.json: {leidas, sitios: {id: {vm, vp, vn, vi, va}}, vistas: {número del vídeo: vistas}}.
# datos/madrid.json no lleva ninguna. Así la guía funciona también sin ellas: basta con borrar ese archivo (la app de iPhone no lo lleva).
#   python3 herramientas/viral.py --sin-cifras   borra ese archivo. Desde entonces el ranking sale de cuántas cuentas enseñan cada sitio
# De cada sitio guarda ahí: vm = [nota, vistas, me gusta, guardados, compartidos, mes del más visto], vp = [ven, van, salta, varios, ahora],
#   vn = [vídeos, cuentas], vi = 1 si es viral y va = nota de la revisión anterior. No se guarda nada de quien hace los vídeos.
# En madrid.json, todos los sitios con vídeo: vc = [cuentas ajenas que lo enseñan, mes del último vídeo]. La app lo usa si no hay nota. El mes sale del número del vídeo, que lleva la fecha dentro.
#   ve = 1 se pone a mano, cuando una segunda revisión confirma que lo enseñan varias cuentas ajenas o la prensa habla de sus colas.
import sys,re,json,subprocess,time,math,os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','datos','madrid.json'); X=R.replace('madrid.json','cifras-madrid.json'); DIA=86400; NOTAS=('vm','vp','vn','vi','va')
URL=re.compile(r'https://www\.tiktok\.com/@[\w.\-]{1,40}/video/\d{10,25}')
PUBLI=re.compile(r'(^|[\s#(*])(publi|publicidad|ad|anuncio|patrocinado|colaboraci[oó]n pagada|paid partnership|sponsored)(?![\w])',re.I) # el que hace el vídeo dice que le han pagado
def lee(u):
    if not URL.fullmatch(u): return {'ok':False}
    for i in range(3):
        h=subprocess.run(['curl','-sL','--proto','=https','--proto-redir','=https','--max-filesize','6000000','--compressed','--max-time','25','-A','Mozilla/5.0','--',u],capture_output=True,text=True,errors='ignore').stdout
        m=re.search(r'id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>(.*?)</script>',h,re.S)
        if m:
            v=json.loads(m[1]).get('__DEFAULT_SCOPE__',{}).get('webapp.video-detail')
            if v is not None:
                if v.get('statusCode'): return {'ok':False}
                t=v['itemInfo']['itemStruct']; s=t.get('statsV2') or t['stats']; a=t.get('authorStatsV2') or t.get('authorStats') or {}
                return dict(ok=True,v=int(s['playCount']),l=int(s['diggCount']),c=int(s['commentCount']),s=int(s['shareCount']),g=int(s['collectCount']),f=int(t.get('createTime') or 0),
                    fo=int(a.get('followerCount') or 0),he=int(a.get('heartCount') or a.get('heart') or 0),nv=int(a.get('videoCount') or 0),ad=bool(PUBLI.search(t.get('desc') or '')) or bool(t.get('isAd')) or bool(t.get('adAuthorization')) or bool(t.get('BAInfo')))
        time.sleep(3+i*4)
    return None
q=lambda x:max(0.,min(1.,x))
def tramo(x,a,b): return q(math.log(max(x,1e-9)/a)/math.log(b/a)) # 0 en a, 1 en b, en escala logarítmica
MEDIA=.016 # guardados más compartidos por vista, la mediana de todos los vídeos leídos
quien=lambda u:u.split('/@')[1].split('/')[0].lower() if '/@' in u else u
def nota(V,hoy,sin_autor=False):
    """V: lista de vídeos de un sitio, cada uno con v l g s f fo he nv ad y, si hace falta, by, propio (cuenta del sitio), entre (sitios que comparten el vídeo) y flojo (no enseña bien el sitio)."""
    L=[]
    for d in V:
        if not d or not d.get('ok'): continue
        ent=max(1,d.get('entre',1)); pag=min(d['v'],45*d['l']+1000); edad=max(1.,(hoy-d['f'])/DIA)
        fe=(.6 if d.get('propio') else 1)*(.25 if d.get('flojo') else 1)*(.5 if d.get('ad') else 1)/ent**.7
        L.append(dict(d,ef=max(1.,pag*fe),fe=fe,pag=pag,edad=edad))
    if not L: return None
    L.sort(key=lambda d:-d['ef']); tot=sum(d['ef'] for d in L); w=[d['ef']**.5 for d in L]; W=sum(w); med=lambda f:sum(a*f(d) for a,d in zip(w,L))/W
    fres=lambda d:.5**(max(0,d['edad']-45)/420)
    # ven: cada vídeo viejo pesa menos, pero sin desaparecer
    ven=tramo(sum(d['ef']*(.35+.65*fres(d)) for d in L),1e4,5e6)
    # van: con pocas vistas, hacia la media (como si ya hubiera 20.000 vistas normales)
    van=tramo((sum((d['g']+d['s'])*d['fe'] for d in L)+MEDIA*2e4)/(sum(d['pag']*d['fe'] for d in L)+2e4),.006,.05)
    def salta1(d):
        a=tramo(d['pag']/max(d.get('fo') or 0,2000),.25,40); m=(d.get('he') or 0)/max(d.get('nv') or 0,1); b=tramo(d['l']/max(m,60),.4,25) if m else a
        return (.5*a+.5*b)*q(d['pag']/6e4)**.5
    salta=med(salta1)
    otras={d.get('by') or i for i,d in enumerate(L) if not d.get('propio') and d['pag']>=8000 and not d.get('flojo')}; n=len(otras)
    varios=[0,.3,.62,.82,.93,1][min(n,5)]
    ritmo=tramo(sum(d['ef']/max(d['edad'],14)*7 for d in L)+1,300,15e4) # vistas por semana de vida
    ahora=.55*max(fres(d)*q(d['ef']/2e4)**.3 for d in L)+.45*ritmo
    P=[ven,van,salta,varios,ahora]; x=.40*ven+.20*van+.14*salta+.14*varios+.12*ahora
    x*=.35+.65*q(ven/.42) # sin alcance no hay viral: que guste a quince mil personas es buen vídeo, no viral
    x=100*q(1.04*x)
    if len(L)==1: x=min(x,74)
    if n==0: x=min(x,55)
    return dict(n=round(x),p=[round(100*a) for a in P],v=sum(d['v'] for d in L),l=sum(d['l'] for d in L),g=sum(d['g'] for d in L),s=sum(d['s'] for d in L),f=L[0]['f'],nv=len(L),nc=max(n,0),tot=tot)
def viral(r): return r['n']>=70 and r['tot']>=4e5 and (r['nc']>=2 or r['nc']==1 and r['tot']>=1.2e6 and r['p'][2]>=55)
def videos(p): return [u.split('?')[0] for u in dict.fromkeys([p.get('tk')]+[t[0] for t in p.get('tks',[])]) if u]
def mes(u): return time.strftime('%Y-%m',time.gmtime(int(re.search(r'/(?:video|photo)/(\d+)',u)[1])>>32))
def sin_cifras(p): # lo que va en madrid.json: cuántas cuentas lo enseñan y desde cuándo, sin ninguna cifra
    for k in NOTAS: p.pop(k,None)
    p.pop('vc',None)
    U=videos(p); O=[u for u in U if not propia(p,u) and u not in p.get('tkx',[])]
    if O: p['vc']=[len({quien(u) for u in O}),max(mes(u) for u in O)]
    if p.get('tk'): p['tkv']=[0,mes(p['tk'])]
    if p.get('tks'): p['tks']=[[t[0].split('?')[0],0,mes(t[0])] for t in p['tks']]
def propia(p,u): # ¿es la cuenta del sitio? Lo dice su Instagram o su nombre
    s=lambda x:re.sub(r'[^a-z0-9]','',(x or '').lower()); a=s(quien(u)); i=s(p.get('ig')); n=s(p['n'])
    return bool(a) and (a==i or len(a)>5 and (a in n or n in a and len(n)>5) or len(i)>5 and (i in a or a in i))
num=lambda u:re.search(r'/(?:video|photo)/(\d+)',u)[1]
def abre(): # madrid.json con las cifras puestas en cada sitio, si las hay
    D=json.load(open(R)); F=json.load(open(X)) if os.path.exists(X) else {'sitios':{},'vistas':{}}
    for p in D['sitios']:
        p.update(F['sitios'].get(p['id'],{}))
        if p.get('tkv'): p['tkv'][0]=F['vistas'].get(num(p['tk']),0)
        for t in p.get('tks',[]): t[1]=F['vistas'].get(num(t[0]),0)
    return D,F.get('leidas')
def guarda(D,leidas): # separa las cifras y escribe los dos archivos, una línea por sitio, para que los cambios se lean bien
    N={p['id']:{k:p[k] for k in NOTAS if k in p} for p in D['sitios'] if p.get('vm')}; V={}
    for p in D['sitios']:
        for u,v in ([(p['tk'],p['tkv'][0])] if p.get('tkv') and p.get('tk') else [])+[(t[0],t[1]) for t in p.get('tks',[]) if len(t)>1]:
            if v: V[num(u)]=v
        sin_cifras(p)
    L=lambda x:json.dumps(x,ensure_ascii=False)
    open(R,'w').write('{\n'+',\n'.join(f'{json.dumps(k)}: {L(v)}' for k,v in D.items() if k!='sitios')+',\n"sitios": [\n'+',\n'.join(L(p) for p in D['sitios'])+'\n]\n}\n')
    if N: open(X,'w').write('{\n"leidas": '+L(leidas)+',\n"sitios": {\n'+',\n'.join(f'{L(k)}: {json.dumps(v,ensure_ascii=False,separators=(",",":"))}' for k,v in N.items())+'\n},\n"vistas": {\n'+',\n'.join(f'"{k}": {v}' for k,v in V.items())+'\n}\n}\n')
    elif os.path.exists(X): os.remove(X)
    return N
def calcula(D,C,hoy,rev=True):
    """Pone las notas en D con las cifras C ({url: cifras}). Devuelve los vídeos que ya no existen."""
    usos={}; mal=[]
    for p in D['sitios']:
        for u in videos(p): usos[u]=usos.get(u,0)+1
    for p in D['sitios']:
        U=videos(p); antes=(p.get('vm') or [None])[0]
        if U and p.get('vm') and not any(u in C for u in U): continue # nadie ha vuelto a leer sus vídeos: se queda como estaba
        for k in ('vm','vp','vn','vi'): p.pop(k,None)
        V=[]
        for u in U:
            d=C.get(u)
            if d and d.get('ok') is False: mal.append((p['id'],u))
            if d and d.get('ok'): V.append(dict(d,u=u,by=quien(u),propio=propia(p,u),entre=usos[u],flojo=u in p.get('tkx',[])))
        t=next((v for v in V if v['u']==(p.get('tk') or '').split('?')[0]),None); p.pop('tkv',None)
        if t: p['tkv']=[t['v'],time.strftime('%Y-%m',time.gmtime(t['f']))]
        r=nota(V,hoy)
        if rev and antes is not None: p['va']=antes
        if not r: p.pop('va',None); continue
        p['vm']=[r['n'],r['v'],r['l'],r['g'],r['s'],time.strftime('%Y-%m',time.gmtime(r['f']))]; p['vp']=r['p']; p['vn']=[r['nv'],r['nc']]
        if viral(r): p['vi']=1
        if p.get('tks'):
            vis={v['u']:v for v in V}; p['tks']=[[u,vis[u]['v'],time.strftime('%Y-%m',time.gmtime(vis[u]['f']))] if u in vis else [u,t[1] if len(t)>1 else 0,t[2] if len(t)>2 else ''] for t in p['tks'] for u in [t[0].split('?')[0]] if not (C.get(u) or {}).get('ok') is False]
            if not p['tks']: p.pop('tks')
    return mal
def probar():
    h=1.8e9; v=lambda **k:dict(dict(ok=True,v=100000,l=3000,g=900,s=700,f=h-100*DIA,fo=40000,he=2e6,nv=600,ad=False,by='a'),**k); N=lambda *V:nota(list(V),h)
    a=N(v()); assert 20<a['n']<65,a
    assert N(v(v=2e6,l=9e4,g=4e4,s=3e4))['n']<=74, 'un solo vídeo no pasa de 74'
    b=N(v(v=2e6,l=9e4,g=4e4,s=3e4),v(by='b',v=8e5,l=4e4,g=2e4,s=9e3)); assert viral(b),b
    assert not viral(N(v(v=9e5,l=2e4))),'un vídeo normal de novecientas mil vistas no es viral'
    assert N(v(v=3e6,l=900,g=50,s=40))['n']<30,'publicidad pagada'
    assert N(v(propio=True))['n']<a['n'] and N(v(entre=6))['n']<a['n'] and N(v(f=h-1500*DIA))['n']<a['n'],'propio, lista y viejo restan'
    assert N(v(),v(by='b'),v(by='c'))['n']>a['n'],'varias cuentas suman'
    assert N(v(v=1500,l=200,g=150,s=80))['n']<20,'mucho gusto con pocas vistas no es viral'
    assert N(v(g=6000,s=3000))['n']>a['n']+4,'que lo guarden sube'
    assert N(v(fo=2000,he=2e4,nv=100))['n']>N(v(fo=4e6,he=9e7,nv=900))['n'],'salirse de lo normal sube'
    assert nota([],h) is None and nota([{'ok':False}],h) is None; print('viralómetro: cuentas de prueba, bien')
def londres(): # sin cifras: cuántas cuentas enseñan cada sitio y de qué mes es cada vídeo. La cabecera y las líneas de los demás sitios se quedan como están
    f=R.replace('madrid.json','londres.json'); T=open(f).read().split('\n'); n=0
    for i,l in enumerate(T):
        if not l.startswith('{"id": '): continue
        c=',' if l.endswith(',') else ''; p=json.loads(l[:-1] if c else l); a=json.dumps(p,ensure_ascii=False); sin_cifras(p); b=json.dumps(p,ensure_ascii=False)
        if json.loads(a)!=json.loads(b): T[i]=b+c; n+=1
    s='\n'.join(T); S=json.loads(s)['sitios']; open(f,'w').write(s); print('londres:',len(S),'sitios,',sum(1 for p in S if p.get('vc')),'con cuentas,',n,'cambiados')
def main():
    arg=sys.argv[1:]; probar()
    if '--probar' in arg: return
    if 'londres' in arg: return londres()
    D,leidas=abre(); hoy=time.time(); C={}; F=arg[arg.index('--cache')+1] if '--cache' in arg else None
    if F and os.path.exists(F): C=json.load(open(F))
    if not F and '--leer' not in arg:
        if '--sin-cifras' in arg:
            for p in D['sitios']: [p.pop(k,None) for k in NOTAS]
        N=guarda(D,leidas); print('sin leer nada:',len(N),'con nota,',sum(1 for p in D['sitios'] if p.get('vc') and p['id'] not in N),'sin nota y con cuentas'); return
    U=[u for u in dict.fromkeys(u for p in D['sitios'] for u in videos(p)) if u not in C] if '--leer' in arg else []; print('por leer:',len(U))
    for k,u in enumerate(U):
        d=lee(u); time.sleep(.6)
        if d: C[u]=d
        if k%20==19 and F: json.dump(C,open(F,'w'),ensure_ascii=False)
    if F: json.dump(C,open(F,'w'),ensure_ascii=False)
    mal=calcula(D,C,hoy)
    N=guarda(D,time.strftime('%Y-%m-%d')); Y=sorted(p['vm'][0] for p in N.values()); print(len(Y),'notas; cuartiles',[Y[int(len(Y)*k)] for k in(.1,.25,.5,.75,.9,.97)] if Y else '','virales',sum(1 for p in N.values() if p.get('vi'))); print('vídeos que ya no existen (buscar otro):',mal)
if __name__=='__main__': main()
