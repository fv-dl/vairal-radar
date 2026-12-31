# Si se han cambiado los ejes del maestro, gira la salida del alumno para que siga valiendo: python rota.py VIEJO.pkl NUEVO.pkl
import sys; from alumno import *; f,g=sys.argv[1:3]; m=Alumno(f); D=pickle.load(open(A+'/datos.pkl','rb')); V=D['T'].astype(np.float32); X=D['LAR'][::3]; Z=[];T=[]
for l in(0,1,2): i=[x for x in X if x[l]]; Z.append(m([x[l] for x in i],l)[0]); T.append(V[[x[3] for x in i]])
Z=np.concatenate(Z); T=np.concatenate(T); a,_,b=np.linalg.svd(Z.T@T); R=a@b; print('coseno antes',(Z*T).sum(1).mean(),'después',((Z@R)*T).sum(1).mean()); o=pickle.load(open(f,'rb')); P=o['P']; P['Wo']=np.asarray(P['Wo'])@R; P['Wb']=np.asarray(P['Wb'])@R; P['Hd']=R.T@np.asarray(P['Hd']); pickle.dump(o,open(g,'wb'))
