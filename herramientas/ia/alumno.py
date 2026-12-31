# El lector: de una frase en español, croata o inglés a 128 números. Se entrena para dar lo mismo que el maestro da con la frase en inglés.
#   python alumno.py NOMBRE pasos=8000 d=160 capas=2 ff=480 e=64 nf=24000 hilos=3
import os,sys,re,json,time,pickle,random,collections; ar=dict(x.split('=') for x in sys.argv[2:] if '=' in x); hil=ar.get('hilos','3'); os.environ['XLA_FLAGS']=f'--xla_cpu_multi_thread_eigen=true intra_op_parallelism_threads={hil}'; os.environ['OMP_NUM_THREADS']=hil
import numpy as np,jax,jax.numpy as jnp,optax,unicodedata
A=os.path.dirname(os.path.abspath(__file__)); NG=24
def pl(s): s=s.lower().replace('€',' euro ').replace('£',' pound ').replace('’','').replace("'",''); return re.sub(r'[^a-z0-9]+',' ',''.join(c for c in unicodedata.normalize('NFD',s) if not unicodedata.combining(c)).replace('đ','d')).strip()
def trozos(w): # la palabra entera y sus trozos de 3, 4 y 5 letras
    b='<'+w+'>'; return [b]+[b[i:i+n] for n in(3,4,5) for i in range(len(b)-n+1) if n<len(b)]
def vocab(D,nf):
    c=collections.Counter()
    for X in(D['LAR'],D['COR']):
        for x in X:
            for s in x[:3]:
                if s: c.update(set(pl(s).split()))
    for k in D['KW']: c.update(set(pl(k[0]).split()))
    g={w:min(25.,n**.75) for w,n in c.items()}
    for l,w,f in D['WL']:
        for y in pl(w).split(): g[y]=g.get(y,0)+min(4,max(0,np.log10(f)+7.3))*.8
    s=collections.Counter()
    for w,x in g.items():
        for t in set(trozos(w)): s[t]+=x*(2.2 if t[0]=='<' and t[-1]=='>' else 1)
    return [t for t,_ in s.most_common(nf)]
class Fichas:
    def __init__(s,voc): s.ix={t:i+1 for i,t in enumerate(voc)}; s.c={}
    def pal(s,w):
        r=s.c.get(w)
        if r is None:
            L=[s.ix[t] for t in trozos(w) if t in s.ix][:NG]; r=np.zeros(NG,np.int32); r[:len(L)]=L
            if len(s.c)<400000: s.c[w]=r
        return r
    def junto(s,LL,U): # varios grupos de frases: las palabras distintas, una sola vez. LL: [(frases, largo)]
        ix={}; T=[]; R=[]
        for X,L in LL:
            I=np.zeros((len(X),L),np.int32)
            for i,x in enumerate(X):
                for j,w in enumerate(x.split()[:L]):
                    n=ix.get(w)
                    if n is None:
                        if len(T)>=U-1: continue
                        n=ix[w]=len(T)+1; T.append(s.pal(w))
                    I[i,j]=n
            R.append((I,(I>0).astype(np.float32)))
        F=np.zeros((U,NG),np.int32); F[1:len(T)+1]=T; return F,R
    def __call__(s,X,L): # lista de frases ya llanas
        F=np.zeros((len(X),L,NG),np.int32); M=np.zeros((len(X),L),np.float32)
        for i,x in enumerate(X):
            for j,w in enumerate(x.split()[:L]): F[i,j]=s.pal(w); M[i,j]=1
        return F,M
def ini(k,c,no):
    ks=iter(jax.random.split(k,60)); g=lambda a,b,e=1.:jax.random.normal(next(ks),(a,b))*e/np.sqrt(a); d,e=c['d'],c['e']
    P=dict(E=jax.random.normal(next(ks),(c['nf']+1,e))*.25,Wp=g(e,d),pos=jax.random.normal(next(ks),(40,d))*.02,li=jax.random.normal(next(ks),(4,d))*.02,wa=jnp.zeros(d),nf=jnp.ones(d),Wo=g(d,128),Wb=g(e,128,.5),H1=g(d,c['h']),h1=jnp.zeros(c['h']),H2=g(c['h'],no,.3),h2=jnp.full(no,-2.5),Hd=g(128,no,.3))
    for i in range(c['capas']): P[f'c{i}']=dict(n1=jnp.ones(d),n2=jnp.ones(d),Q=g(d,3*d),O=g(d,d,.5),A=g(d,c['ff']),a=jnp.zeros(c['ff']),B=g(c['ff'],d,.5))
    return P
fq=lambda w:w+jax.lax.stop_gradient(jnp.round(w/(jnp.abs(w).max()/127+1e-12))*(jnp.abs(w).max()/127+1e-12)-w) # como quedará en 8 bits
fqf=lambda w:w+jax.lax.stop_gradient((lambda e:jnp.round(w/e)*e)(jnp.abs(w).max(1,keepdims=True)/127+1e-12)-w)
def pesa(P,c): return jax.tree.map(lambda w:fq(w) if w.ndim==2 else w,{x:y for x,y in P.items() if x!='E'})|{'E':fqf(P['E']) if not c.get('q4') else P['E']+jax.lax.stop_gradient((lambda e:jnp.clip(jnp.round(P['E']/e),-7,7)*e)(jnp.abs(P['E']).max(1,keepdims=True)/7+1e-12)-P['E'])}
def palabras(P,F,k=None):
    fm=(F>0).astype(jnp.float32)
    if k is not None: fm=fm*(jax.random.uniform(k,fm.shape)>.12)
    return (P['E'][F]*fm[...,None]).sum(-2)/jnp.sqrt(jnp.maximum(fm.sum(-1),1.))[...,None]
def red(P,c,w,M,li,k=None,pd=.1): # w: vectores de las palabras (B,L,e)
    rms=lambda x,g:x*g/jnp.sqrt((x*x).mean(-1,keepdims=True)+1e-6); d=c['d']; B,L,_=w.shape
    if k is not None: k,k2,k3=jax.random.split(k,3); M=M*jnp.where(M.sum(1,keepdims=True)>3,(jax.random.uniform(k2,M.shape)>.05),1.)
    x=w@P['Wp']+P['pos'][:L]+P['li'][li][:,None]
    dr=lambda x,k:x if k is None else x*(jax.random.uniform(k,x.shape)>pd)/(1-pd); H=c['cab']; am=(1-M)[:,None,None]*-1e9
    for i in range(c['capas']):
        C=P[f'c{i}']; ka=kb=None
        if k is not None: k,ka,kb=jax.random.split(k,3)
        q,v,u=jnp.split((rms(x,C['n1'])@C['Q']).reshape(B,L,3,H,d//H),3,2); q,v,u=q[:,:,0],v[:,:,0],u[:,:,0]; a=jax.nn.softmax(jnp.einsum('bihd,bjhd->bhij',q,v)/np.sqrt(d//H)+am,-1); x=x+dr(jnp.einsum('bhij,bjhd->bihd',a,u).reshape(B,L,d)@C['O'],ka)
        x=x+dr(jax.nn.relu(rms(x,C['n2'])@C['A']+C['a'])@C['B'],kb)
    x=rms(x,P['nf']); a=jnp.exp(jnp.clip(x@P['wa'],-4,4))*M; s=a.sum(1,keepdims=True)+1e-6; h=(x*a[...,None]).sum(1)/s; b=(w*a[...,None]).sum(1)/s
    z=h@P['Wo']+b@P['Wb']; z=z/jnp.sqrt((z*z).sum(1,keepdims=True)+1e-8); y=jax.nn.relu(dr(h,k3 if k is not None else None)@P['H1']+P['h1'])@P['H2']+z@P['Hd']*3+P['h2']; return z,y
class Alumno:
    def __init__(s,f): o=pickle.load(open(f,'rb')); s.P=jax.tree.map(jnp.array,o['P']); s.c=o['c']; s.F=Fichas(o['voc']); s.voc=o['voc']; s.f=jax.jit(lambda P,F,M,l:(lambda P:red(P,s.c,palabras(P,F),M,l))(pesa(P,s.c) if s.c.get('cu') else P))
    def __call__(s,X,li,L=36,lote=256):
        X=[pl(x) for x in X]; o=np.argsort([len(x.split()) for x in X],kind='stable'); Z=np.zeros((len(X),128),np.float32); Y=None; li=np.full(len(X),li) if np.isscalar(li) else np.asarray(li)
        for b in range(0,len(X),lote):
            i=o[b:b+lote]; m=max(len(X[j].split()) for j in i); m=next(q for q in(4,8,16,24,L) if q>=min(m,L)); F,M=s.F([X[j] for j in i],m); n=len(i)
            if n<lote: F=np.concatenate([F,np.zeros((lote-n,*F.shape[1:]),np.int32)]); M=np.concatenate([M,np.zeros((lote-n,m),np.float32)])
            z,y=s.f(s.P,F,M,np.concatenate([li[i],np.zeros(lote-n,int)])); z=np.asarray(z)[:n]; y=np.asarray(jax.nn.sigmoid(y))[:n]
            if Y is None: Y=np.zeros((len(X),y.shape[1]),np.float32)
            Z[i]=z; Y[i]=y
        return Z,Y
def errata(w,r):
    if len(w)<4 or w.isdigit(): return w
    i=r.randrange(1,len(w)); q=r.random(); AB='abcdefghijklmnopqrstuvwxyz'
    return w[:i]+w[i+1:] if q<.3 else w[:i]+w[i-1]+w[i:] if q<.45 else w[:i-1]+w[i]+w[i-1]+w[i+1:] if q<.7 else w[:i]+r.choice(AB)+w[i+1:] if q<.9 else w[:i]+r.choice(AB)+w[i:]
def main():
    nom=sys.argv[1]; g=lambda k,v:type(v)(ar.get(k,v)); D=pickle.load(open(A+'/datos.pkl','rb')); c=dict(d=g('d',160),e=g('e',64),capas=g('capas',2),ff=g('ff',480),cab=g('cab',4),h=g('h',96),nf=g('nf',24000),q4=g('q4',0)); T=g('pasos',8000); r=random.Random(g('semilla',1)); rn=np.random.default_rng(g('semilla',1)); print(nom,c,T,flush=True)
    voc=pickle.load(open(A+'/'+ar['desde'],'rb'))['voc'] if 'desde' in ar else vocab(D,c['nf']); c['nf']=len(voc); FI=Fichas(voc); VT=D['T'].astype(np.float32); no=len(D['K'])*2+len(D['TI']); nk=len(D['K']); WT=D['WT'].astype(np.float32); print('trozos',len(voc),voc[:8],voc[-8:],flush=True)
    LA=[([pl(s) if s else None for s in x[:3]],x[3],x[4],x[5]) for x in D['LAR']]; CO=[([pl(s) if s else None for s in x[:3]],x[3],x[4],x[5]) for x in D['COR']]; r.shuffle(LA); val,LA=LA[:300],LA[300:]; LL=[LA_ for LA_ in LA if len(LA_[0][0].split())<=14],[x for x in LA if len(x[0][0].split())>14]; print('largas',len(LL[0]),len(LL[1]),'cortas',len(CO),flush=True)
    mw=lambda x:max(len(y.split()) for y in x[0] if y); CC={7:[x for x in CO if mw(x)<=7],14:[x for x in CO if mw(x)>7]}; print({k:len(v) for k,v in CC.items()})
    KW=[(pl(', '.join(p)),t,i) for a,t,i in D['KW'] for p in [a.split(',')]]; wl=[(l,pl(w)) for l,w,f in D['WL']]; wp=np.array([max(f,2e-8)**.35 for _,_,f in D['WL']])*np.array([1. if l<2 else .7 for l,_,_ in D['WL']]); wp/=wp.sum(); wc=np.cumsum(wp); LT=np.array([x[1] for x in LA])
    labs=np.zeros(no,np.float32); wy=np.concatenate([np.ones(nk)*1.6,np.ones(nk)*.6,np.ones(len(D['TI']))]).astype(np.float32); tau=.05
    P=ini(jax.random.PRNGKey(g('semilla',1)),c,no)
    if 'desde' in ar: P=jax.tree.map(jnp.array,pickle.load(open(A+'/'+ar['desde'],'rb'))['P'])
    lr=optax.warmup_cosine_decay_schedule(0,g('lr',2.5e-3),min(400,T//5),T,1e-5); op=optax.chain(optax.clip_by_global_norm(1.),optax.adamw(lr,b2=.98,weight_decay=.01,mask=jax.tree.map(lambda w:w.ndim==2,P))); S=op.init(P); EM=P
    def perd(P,k,cu,C,FU,lot):
        tot=0; k=jax.random.split(k,4); P=pesa(P,c) if cu else P; WU=palabras(P,FU,k[3])
        for q,((I,M),li,t,pe,Y,py) in enumerate(lot):
            z,y=red(P,c,WU[I],M,li,k[q]); tot+=(pe*(1-(z*t).sum(1))).sum()/pe.sum()*(2. if q<2 else 1.5)
            if q<2: lt=t@C.T/tau; ls=z@C.T/tau; pt=jax.nn.softmax(lt,-1); tot+=(pe*(pt*(jax.nn.log_softmax(lt,-1)-jax.nn.log_softmax(ls,-1))).sum(1)).sum()/pe.sum()*.7; m=py[:,None]*wy*(1+2*Y)*jnp.concatenate([jnp.ones(nk),jnp.full(nk,1. if q else 0.),jnp.ones(len(D['TI']))]); tot+=(m*(jax.nn.softplus(y)-Y*y)).sum()/(py.sum()*no+1e-6)*float(g('pr',2.))
        return tot
    @jax.jit
    def paso(P,S,EM,k,C,FU,lot): l,G=jax.value_and_grad(perd)(P,k,False,C,FU,lot); u,S=op.update(G,S,P); P=optax.apply_updates(P,u); return P,S,jax.tree.map(lambda a,b:.998*a+.002*b,EM,P),l
    @jax.jit
    def pasoq(P,S,EM,k,C,FU,lot): l,G=jax.value_and_grad(perd)(P,k,True,C,FU,lot); u,S=op.update(G,S,P); P=optax.apply_updates(P,u); return P,S,jax.tree.map(lambda a,b:.998*a+.002*b,EM,P),l
    lian=lambda l:3 if r.random()<.3 else r.randrange(3) if r.random()<.06 else l
    def mancha(s,p):
        W=s.split()
        if r.random()<p: i=r.randrange(len(W)) if W else 0; W[i:i+1]=[errata(W[i],r)] if W else []
        if len(W)>3 and r.random()<.08: W.pop(r.randrange(len(W)))
        return ' '.join(W)
    def lote(q):
        b=q%2; X=[];Lg=[];t=[];pe=[];Y=[];py=[]; mL=(14,28)[b]
        for x in r.sample(LL[b],(56,26)[b]):
            for l in range(3): X.append(x[0][l]); Lg.append(lian(l)); t.append(x[1]); pe.append(1. if l<2 else .7); Y.append(x[2] if x[2] is not None else labs); py.append(x[3])
        for kw in r.sample(KW,6): W=kw[0].split(); X.append(kw[0]); Lg.append(lian(0)); t.append(kw[1]); pe.append(.35); Y.append(labs); py.append(0)
        X0=X; l0=(np.array(Lg),VT[t],np.array(pe,np.float32),np.stack(Y),np.array(py,np.float32)); tt=list(t); X=[];Lg=[];t=[];pe=[];Y=[];py=[]
        cL=(7,14)[r.random()<.4]
        for x in r.sample(CC[cL],112):
            la=[l for l in range(3) if x[0][l]]; la=r.sample(la,2) if len(la)>2 else la
            for l in la: X.append(mancha(x[0][l],.22)); Lg.append(lian(l)); t.append(x[1]); pe.append(1. if l<2 else .7); Y.append(x[2] if x[2] is not None else labs); py.append(x[3])
        X1=X; l1=(np.array(Lg),VT[t],np.array(pe,np.float32),np.stack(Y),np.array(py,np.float32)); w=np.minimum(np.searchsorted(wc,rn.random(288)),len(wl)-1)
        X2=[errata(wl[i][1],r) if r.random()<.12 else wl[i][1] for i in w]; l2=(np.array([wl[i][0] if r.random()<.75 else 3 for i in w]),WT[w],np.ones(len(w),np.float32),np.zeros((len(w),1),np.float32),np.zeros(len(w),np.float32))
        C=VT[np.array(list(dict.fromkeys(tt+t))[:300]+list(rn.choice(LT,500)))][:500]; F,I=FI.junto([(X0,mL),(X1,cL),(X2,2)],2600); return C,F,tuple((i,*l) for i,l in zip(I,(l0,l1,l2)))
    k=jax.random.PRNGKey(5); t0=time.time(); L=[]; qd=int(T*.8); from evalua import evalua; import threading,queue; Q=queue.Queue(8)
    def hilo():
        for i in range(1,T+1): Q.put(lote(i))
    threading.Thread(target=hilo,daemon=True).start()
    for i in range(1,T+1):
        C,FU,lo=Q.get(); k,a=jax.random.split(k); P,S,EM,l=(pasoq if i>qd else paso)(P,S,EM,a,C,FU,lo); L.append(l)
        if i%100==0 or i==20: print(i,round(float(np.mean([float(x) for x in L[-100:]])),4),round(time.time()-t0),'s',flush=True)
        if i%g('cada',1000)==0 or i==T:
            c['cu']=int(i>qd); pickle.dump(dict(P=jax.tree.map(np.asarray,EM),c=dict(c),voc=voc),open(f'{A}/{nom}.pkl','wb')); m=Alumno(f'{A}/{nom}.pkl'); co=[float((m([v[0][l] for v in val],l)[0]*VT[[v[1] for v in val]]).sum(1).mean()) for l in range(3)]; print('  ',i,'coseno con el maestro (es hr en)',[round(x,3) for x in co],evalua(m),flush=True)
if __name__=='__main__': main()
