# reads decision dump (path in env DEC), evaluates candidates with gnubg; writes per-decision results to OUT
import gnubg, os, sys, time
DEC=os.environ['DEC']; OUT=os.environ['OUT']; PL=int(os.environ.get('PLIES','2')); TOP=int(os.environ.get('TOP','6')); MAXD=int(os.environ.get('MAXD','1000000000'))
ci=gnubg.cubeinfo(1,-1,1)
ec0=gnubg.evalcontext(0,0,1,1,0.0); ecN=gnubg.evalcontext(0,PL,1,1,0.0)
def board(v):
    p=v[:24]; nr=[0]*25; on=[0]*25
    for i in range(24):
        if p[i]>0: nr[i]=p[i]
        elif p[i]<0: on[23-i]=-p[i]
    nr[24]=v[24]; on[24]=v[25]
    return (tuple(nr),tuple(on))
def ev(v,ec):
    # returns (mover equity, mover win prob) for after-move position v
    if v[26]==15:
        g=2 if v[27]==0 else 1
        if g==2 and (v[25]>0 or any(x<0 for x in v[0:6])): g=3
        return (float(g),1.0)
    r=gnubg.evaluate(board(v),ci,ec)
    return (-r[5],1.0-r[0])
f=open(DEC); o=open(OUT,'w'); t0=time.time(); nd=0
while nd<MAXD:
    h=f.readline()
    if not h: break
    _,a,b,k,c1,c2,ch=h.split(); k=int(k); picks=[int(c1),int(c2),int(ch)]
    pos=f.readline()
    cands=[list(map(int,f.readline().split())) for _ in range(k)]
    e0=[ev(c,ec0) for c in cands]
    order=sorted(range(k),key=lambda i:-e0[i][0])
    sel=set(order[:TOP])|set(picks)
    # also the best by win prob at 0-ply
    sel|=set(sorted(range(k),key=lambda i:-e0[i][1])[:3])
    b0=max(range(k),key=lambda i:e0[i][1])
    sel.add(b0)
    eN={i:ev(cands[i],ecN) for i in sel}
    be=max(x[0] for x in eN.values()); bw=max(x[1] for x in eN.values())
    bi=max(eN,key=lambda i:eN[i][0])
    line='%s %s %d %d %.5f %.5f %s %s'%(a,b,k,bi,be,bw,' '.join('%.5f,%.5f'%eN[i] for i in picks),pos.strip().replace(' ',','))
    o.write(line+' %.5f,%.5f\n'%eN[b0])
    nd+=1
    if nd%500==0: o.flush(); sys.stderr.write('%d %.0fs\n'%(nd,time.time()-t0))
o.close()
