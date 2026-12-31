# ¿Se puede adivinar la nota de viral de un sitio sin mirar sus vídeos? Validación cruzada de 10 partes, con marcas y vídeos compartidos en la misma parte
import json,re,sys,numpy as np,collections,warnings; warnings.filterwarnings('ignore'); from textos import *; from scipy.stats import spearmanr,kendalltau; from sklearn.linear_model import Ridge; from sklearn.ensemble import HistGradientBoostingRegressor
R,K=sitios(); M=[p for p in R if p['c']=='madrid']; V=[p for p in M if p.get('vm')]; y=np.array([p['vm'][0] for p in V],float); TI=sorted({p['t'] for p in R})
FUGA=re.compile(r'viral|tik ?tok|instagram|\breels?\b|social media|on social|networks|influencer|\bviews?\b (?!of|over|from|across)|\bvideos?\b|\bqueues?\b|\bqueuing|\bfamous\b.{0,30}(online|video)|likes\b|followers|trend',re.I)
def limpia(s): return ' '.join(x for x in re.split(r'(?<=[.;])\s+',s or '') if not FUGA.search(x))
def grupos(L):
    pa=list(range(len(L))); 
    def f(i):
        while pa[i]!=i: i=pa[i]
        return i
    G=collections.defaultdict(list); s=lambda x:re.sub(r'[^a-z0-9 ]','',x.lower())
    for i,p in enumerate(L):
        n=s(p['n']).split(); ks={'n:'+' '.join(n[:2])} if len(n)>1 else {'n:'+n[0]} if n else set()
        if n and len(n[0])>4 and n[0] not in('museo','mercado','parque','taberna','mirador','jardin','palacio','restaurante','pasteleria','teatro','monasterio','iglesia','convento','libreria','casa','coffee','burger','azotea','fuente','jardines','museum','bodega','bodegas','pizzeria','heladeria','madrid','belen','sala','real','torre','estacion','biblioteca','fundacion','centro','plaza','calle','barrio','ramen','vintage','sushi','sastreria'): ks.add('m:'+n[0])
        if p.get('ig'): ks.add('i:'+p['ig'].lower())
        for u in [p.get('tk')]+[t[0] for t in p.get('tks',[])]:
            if u: ks.add('v:'+u.split('?')[0])
        w=re.sub(r'https?://(www\.)?','',p.get('web') or '').split('/')[0]
        if w and not re.search(r'google|instagram|facebook|esmadrid|madrid\.es|comunidad|thefork|covermanager|patrimonio|elcorteingles',w): ks.add('w:'+w)
        for k in ks: G[k].append(i)
    for L_ in G.values():
        if len(L_)<25:
            for i in L_[1:]: pa[f(i)]=f(L_[0])
    return np.array([f(i) for i in range(len(L))])
def rasgos_num(p):
    r=[p['ras'].get(k,0)/3 for k in K]; e=p['esp'][0]; op=p.get('op') or ''; edad=(2027-int(op[:4])-int(op[5:7] or 6)/12) if re.match(r'\d{4}-\d\d',op) else 8.
    o=[p.get('pr',0)/4,float(not p.get('pr')),float(e==3),float(e==2),float(bool(p.get('uq'))),float(edad<.5),float(edad<1.2),float(bool(p.get('un'))),float(p.get('z',0)),float(bool(p.get('sp'))),float((p.get('dif') or [0])[0]>=3),float('sin reserva' in p.get('et',[]))]
    return r,[float(p['t']==t) for t in TI],o
def mide(P,y,nom,ver=True):
    q=np.percentile(y,75); o=np.argsort(-P)[:20]; r=dict(rho=spearmanr(P,y)[0],mae=np.abs(P-y).mean(),p20=float((y[o]>=q).mean()),m20=float(y[o].mean()))
    if ver: print(f"{nom:44s} rho {r['rho']:.3f}  error {r['mae']:.1f}  de 20 elegidos, en el cuarto de arriba {r['p20']:.2f}, nota media real {r['m20']:.0f}")
    return r
def partes(g,n=10,s=0):
    u=np.unique(g); rng=np.random.default_rng(s); rng.shuffle(u); t={x:0 for x in range(n)}; f={}
    c=collections.Counter(g)
    for x in sorted(u,key=lambda x:-c[x]): k=min(t,key=t.get); f[x]=k; t[k]+=c[x]
    return np.array([f[x] for x in g])
def cv(h,X,y,g,rep=3):
    P=np.zeros((rep,len(y)))
    for s in range(rep):
        fo=partes(g,10,s)
        for k in range(10): tr=fo!=k; P[s,~tr]=h(X[tr],y[tr],X[~tr])
    return P.mean(0)
def ridge(l):
    def h(A_,b,C):
        m,s=A_.mean(0),A_.std(0)+1e-6; ok=A_.std(0)>1e-6; return Ridge(alpha=l).fit((A_[:,ok]-m[ok]),b).predict(C[:,ok]-m[ok])
    return h
def vec(k,l=8.): # vecinos en el espacio de los textos
    def h(A_,b,C): S=C@A_.T; o=np.argsort(-S,1)[:,:k]; w=np.exp(l*np.take_along_axis(S,o,1)); return (w*b[o]).sum(1)/w.sum(1)
    return h
if __name__=='__main__':
    from maestro import Maestro; Ma=Maestro(2); g=grupos(V); print(len(V),'grupos',len(set(g)),'mayor',max(collections.Counter(g).values()))
    tx=lambda p,li:[(limpia(x) if li else x) or p['n'] for x in((p['tr'].get('esp') or [0,0,''])[2] or p['tr']['w'][2],p['tr']['w'][2],p['tr']['g'][2])]
    T=[[float(p['t']==t) for t in TI] for p in V]; T=np.array(T); N=[rasgos_num(p) for p in V]; RA=np.array([a for a,_,_ in N]); OT=np.array([c for _,_,c in N])
    def mt(A_,b,C): m=b.mean(); u=(A_*b[:,None]).sum(0)+6*m; n=A_.sum(0)+6; return C@(u/n)
    rng=np.random.default_rng(0); mide(np.array([np.mean(y)]*len(y))+rng.normal(size=len(y))*1e-3,y,'al azar'); mide(cv(mt,T,y,g),y,'media del tipo'); mide(cv(ridge(30),np.c_[T*3,OT],y,g),y,'tipo, precio, especial, edad'); mide(cv(ridge(30),np.c_[T,RA*1.5,OT],y,g),y,'y los rasgos')
    for li in(0,1):
        X=[tx(p,li) for p in V]; W=sum(Ma([x[i] for x in X],ver=False) for i in range(3)); W/=np.linalg.norm(W,axis=1,keepdims=True); print('--- textos','limpios' if li else 'enteros')
        for k in(5,15,30): mide(cv(vec(k),W,y,g),y,f'vecinos {k}')
        for l in(1,3,8): mide(cv(ridge(l),W,y,g),y,f'vector, ridge {l}')
        for a in(.5,1.): 
            for l in(8,20,40): mide(cv(ridge(l),np.c_[W*3,T*a,RA*a,OT],y,g),y,f'todo junto {a} {l}')
        P=cv(ridge(20),np.c_[W*3,T,RA,OT],y,g); Q=cv(vec(15),W,y,g); mide(.5*P+.5*Q,y,'todo + vecinos'); H=cv(lambda a,b,c:HistGradientBoostingRegressor(max_iter=120,learning_rate=.04,max_leaf_nodes=8,min_samples_leaf=20,l2_regularization=5).fit(a,b).predict(c),np.c_[T,RA,OT,W@np.linalg.svd(W-W.mean(0),full_matrices=False)[2][:24].T],y,g,1); mide(H,y,'árboles'); mide((P+H)/2,y,'todo + árboles')
