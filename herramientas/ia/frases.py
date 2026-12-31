# Las frases de entrenamiento con rasgos, ya leídas por el alumno: las más parecidas a lo que se pide ayudan a decir qué rasgos se buscan
import sys; from alumno import *; from textos import *
def etiquetadas():
    D=pickle.load(open(A+'/datos.pkl','rb')); vis=set(); S=[]; Y=[]
    for x in D['COR']:
        if x[4] is not None and x[5]>=1:
            k=(x[0],x[1],x[2])
            if k in vis: continue
            vis.add(k); S.append(k); Y.append(x[4])
    return D,S,np.stack(Y)
if __name__=='__main__':
    m=Alumno(sys.argv[1]); D,S,Y=etiquetadas(); Z=np.zeros((len(S),128),np.float32)
    for l in range(3): i=[j for j,s in enumerate(S) if s[l]]; Z[i]+=m([S[j][l] for j in i],l)[0]
    Z/=np.linalg.norm(Z,axis=1,keepdims=True); np.savez(A+'/frases.npz',Z=Z,Y=Y); print(Z.shape)
    q=np.round(Z/np.abs(Z).max(1,keepdims=True)*127).astype(np.int8); par=[]; ini=[0]
    for y in Y: j=np.where(y>0)[0]; par+= [(int(a),int(round(y[a]*3))) for a in j]; ini.append(len(par))
    json.dump(dict(n=len(q),ini=ini,par=par),open(A+'/frases.json','w')); open(A+'/frases.bin','wb').write(q.tobytes())
