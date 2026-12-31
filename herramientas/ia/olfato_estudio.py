from olfato_base import *; from maestro import Maestro; from sklearn.feature_extraction.text import TfidfVectorizer; import os
os.environ['OMP_NUM_THREADS']='2'; Ma=Maestro(2); g=grupos(V); tx=lambda p,li:[(limpia(x) if li else x) or p['n'] for x in((p['tr'].get('esp') or [0,0,''])[2] or p['tr']['w'][2],p['tr']['w'][2],p['tr']['g'][2])]
FE=re.compile(r'viral|tik ?tok|instagram|redes|influencer|v[ií]deo|\bcolas?\b|visualiz|seguidor|tendencia|de moda|famos',re.I); lim=lambda s:' '.join(x for x in re.split(r'(?<=[.;])\s+',s or '') if not FE.search(x))
X=[tx(p,1) for p in V]; W=sum(Ma([x[i] for x in X],ver=False) for i in range(3)); W/=np.linalg.norm(W,axis=1,keepdims=True)
KWs=[','.join(x for x in p['kw'].split(',') if not FE.search(x)) for p in V]; ES=[f"{p['n']}. {lim((p['tr'].get('esp') or [''])[0])} {lim(p['w'][0])} {lim(p['g'][0])} {k} {k}" for p,k in zip(V,KWs)]
T=np.array([[float(p['t']==t) for t in TI] for p in V]); N=[rasgos_num(p) for p in V]; RA=np.array([a for a,_,_ in N]); OT=np.array([c for _,_,c in N]); B=[p['b'] for p in V]; ub=[b for b,c in collections.Counter(B).items() if c>7]; LO=np.array([[float(b==x) for x in ub]+[min(8,np.hypot((p['ll'][0]-40.4169)*111,(p['ll'][1]+3.7035)*85))/8] for b,p in zip(B,V)])
def nk(K): d=np.sqrt(np.diag(K))+1e-9; return K/d[:,None]/d[None]
z=lambda X:(X-X.mean(0)); Kv=nk(z(W)@z(W).T); tf=TfidfVectorizer(min_df=2,ngram_range=(1,2),sublinear_tf=True,strip_accents='unicode').fit_transform(ES); Kt=nk((tf@tf.T).toarray()); Kr=nk(z(RA)@z(RA).T); Ko=nk(z(OT)@z(OT).T); Ky=T@T.T; Kl=nk(z(LO)@z(LO).T)
rk=lambda y:(np.argsort(np.argsort(y,kind='stable'))+.5)/len(y)
def aj(Kx,l,yy): # ridge de núcleo con media
    def f(tr,te): b=yy[tr]; m=b.mean(); a=np.linalg.solve(Kx[np.ix_(tr,tr)]+l*np.eye(len(tr)),b-m); return Kx[np.ix_(te,tr)]@a+m
    return f
def cvk(f,rep=5):
    P=np.zeros((rep,len(y)))
    for s in range(rep):
        fo=partes(g,10,s)
        for k in range(10): tr=np.where(fo!=k)[0]; te=np.where(fo==k)[0]; P[s,te]=f(tr,te)
    return P.mean(0)
yr=np.array([np.mean(rk(y)[y==v]) for v in y])

# elegir la receta dentro de cada parte, sin mirar lo que luego se examina
RE=dict(rasgos=Kr,rt=Kr+Ky+Ko,rtt=Kr+Kt+Ky+Ko,rrt=2*Kr+Kt+.5*Ky+.5*Ko,rrv=2*Kr+Kv+Kt+.5*Ky+.5*Ko,todo=Kv+Kt+Kr+Ky+Ko,prod=Kr+Kr*Kr+Ky+.5*Ko); LL=(3,10,30); YY=dict(nota=y/25,puesto=yr*3); out=[]; eleg=collections.Counter()
def dentro(tr,sem):
    fo=partes(g[tr],5,sem); best=(-9,)
    for r,KK in RE.items():
        for ny,yy in YY.items():
            P={l:np.zeros(len(tr)) for l in LL}
            for k in range(5):
                a=tr[fo!=k]; b=tr[fo==k]; w,U=np.linalg.eigh(KK[np.ix_(a,a)]); m=yy[a].mean(); c=U.T@(yy[a]-m); KB=KK[np.ix_(b,a)]@U
                for l in LL: P[l][fo==k]=KB@(c/(w+l))+m
            for l in LL:
                s=spearmanr(P[l],y[tr])[0]
                if s>best[0]: best=(s,r,ny,l)
    return best
PP=np.zeros((2,len(y)))
for s in range(2):
    fo=partes(g,10,50+s)
    for k in range(10):
        tr=np.where(fo!=k)[0]; te=np.where(fo==k)[0]; b=dentro(tr,k); eleg[b[1:]]+=1; q=aj(RE[b[1]],b[3],YY[b[2]])(tr,te); q=(q-YY[b[2]].mean())/YY[b[2]].std(); PP[s,te]=q
    mide(PP[s]*0+np.interp(rk(PP[s]),np.linspace(0,1,len(y)),np.sort(cvk(aj(Kr,8,y/25),1))*25),y,f'elegida por dentro, vuelta {s+1}')
P=PP.mean(0); print(eleg.most_common(5)); r=spearmanr(P,y)[0]; ug=np.unique(g); ig={u:np.where(g==u)[0] for u in ug}; rng=np.random.default_rng(3); B=[]
for _ in range(1000): i=np.concatenate([ig[u] for u in rng.choice(ug,len(ug))]); B.append(spearmanr(P[i],y[i])[0])
print('media de las dos vueltas: rho',round(r,3),'intervalo del 95 %',np.percentile(B,[2.5,97.5]).round(3))
for n in(20,50,100): o=np.argsort(-P)[:n]; print(n,'elegidos: en el cuarto de arriba',round(float((y[o]>=np.percentile(y,75)).mean()),2),'nota media',round(float(y[o].mean()),1))
# ¿y sin los rasgos que puso una persona sabiendo lo que era famoso (primera, wow)?
i=[j for j,k in enumerate(K) if k not in('primera','wow')]; Kr2=nk(z(RA[:,i])@z(RA[:,i]).T); mide(cvk(aj(Kr2,8,y/25),3),y,'rasgos sin primera ni wow'); mide(cvk(aj(Kr,8,y/25),3),y,'rasgos')
# intervalo del parecido: media y desvío de los vecinos con cifras
S=W@W.T
for k in(3,8,15,25):
    lo=np.zeros(len(y));hi=np.zeros(len(y))
    for i in range(len(y)):
        o=[j for j in np.argsort(-S[i]) if g[j]!=g[i]][:k]; lo[i],hi[i]=np.percentile(y[o],[20,80])
    print('vecinos',k,'dentro del intervalo 20-80:',round(float(((y>=lo)&(y<=hi)).mean()),2),'ancho medio',round(float((hi-lo).mean()),1))
