# Viralómetro: lee las cifras reales de cada vídeo de TikTok y pone una nota de 0 a 100.
#   python3 herramientas/viral.py            lee TikTok y pone al día las notas (unos 3 s por vídeo; se puede cortar y seguir)
#   python3 herramientas/viral.py --cache F  usa las cifras ya leídas en el archivo F ({url: cifras}) y lee solo las que falten
#   python3 herramientas/viral.py --notas    no lee nada: vuelve a calcular las notas con las cifras guardadas
# En cada sitio deja vm = [nota, vistas, me gusta, guardados, compartidos, mes del vídeo] y va = nota de la revisión anterior.
# Nota = 60 % vistas (de 1.000 a 4 millones, en escala logarítmica) + 22 % respuesta por vista + 18 % lo reciente que es.
# Un vídeo con muchísimas vistas y casi ningún me gusta suele ser publicidad pagada: cuenta como mucho 45 vistas por cada me gusta.
import sys,re,json,subprocess,time,math,os,datetime
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','datos','madrid.json')
def lee(u):
    for i in range(3):
        h=subprocess.run(['curl','-sL','--max-time','25','-A','Mozilla/5.0',u.split('?')[0]],capture_output=True,text=True,errors='ignore').stdout
        m=re.search(r'id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>(.*?)</script>',h,re.S)
        if m:
            v=json.loads(m[1]).get('__DEFAULT_SCOPE__',{}).get('webapp.video-detail')
            if v is not None:
                if v.get('statusCode'): return {'ok':False}
                t=v['itemInfo']['itemStruct'];s=t.get('statsV2') or t['stats']; return {'ok':True,'v':int(s['playCount']),'l':int(s['diggCount']),'c':int(s['commentCount']),'s':int(s['shareCount']),'g':int(s['collectCount']),'f':int(t.get('createTime') or 0)}
        time.sleep(3+i*4)
    return None
q=lambda x:max(0,min(1,x))
def nota(d,hoy):
    v=max(1,min(d['v'],45*d['l']+1000)); a=q((math.log10(v)-3)/3.6); r=(d['l']+4*d['g']+5*d['s'])/v; b=q(math.log10(max(r,1e-4)/.02)/math.log10(.5/.02))*q(v/3000); m=(hoy-d['f'])/2629800; return round(100*(.60*a+.22*b+.18*q(1-(m-3)/33)))
def escribe(D,R=R): # una línea por sitio, para que los cambios se lean bien
    open(R,'w').write('{\n'+',\n'.join(f'{json.dumps(k)}: {json.dumps(v,ensure_ascii=False)}' for k,v in D.items() if k!='sitios')+',\n"sitios": [\n'+',\n'.join(json.dumps(p,ensure_ascii=False) for p in D['sitios'])+'\n]\n}\n')
def main():
    D=json.load(open(R)); hoy=time.time(); arg=sys.argv[1:]; C={}; F=arg[arg.index('--cache')+1] if '--cache' in arg else None
    if F and os.path.exists(F): C=json.load(open(F))
    S=[p for p in D['sitios'] if p.get('tk')]; mal=[]; n=0
    for p in D['sitios']:
        if not p.get('tk'): p.pop('vm',None); p.pop('va',None)
    for p in S:
        if '--notas' in arg and p.get('vm'):
            _,v,l,g,s,f=p['vm']; d={'ok':True,'v':v,'l':l,'g':g,'s':s,'f':datetime.datetime.strptime(f,'%Y-%m').timestamp()}
        else:
            d=C.get(p['tk']) or C.get(p['tk'].split('?')[0])
            if not d: d=lee(p['tk']); C[p['tk']]=d; n+=1; time.sleep(.7)
            if n and n%20==0 and F: json.dump(C,open(F,'w'),ensure_ascii=False)
        if d and d.get('ok'):
            x=nota(d,hoy)
            if p.get('vm') and '--notas' not in arg: p['va']=p['vm'][0]
            p['vm']=[x,d['v'],d['l'],d['g'],d['s'],time.strftime('%Y-%m',time.gmtime(d['f']))]
        elif d and d.get('ok') is False: mal.append(p['id'])
    if F: json.dump(C,open(F,'w'),ensure_ascii=False)
    escribe(D)
    X=sorted(p['vm'][0] for p in S if p.get('vm')); print(len(X),'notas; cuartiles',[X[int(len(X)*k)] for k in(.1,.25,.5,.75,.9,.97)] if X else ''); print('vídeos que ya no existen (buscar otro):',mal)
if __name__=='__main__': main()
