# label canonical positions (side to move = positive) with gnubg P(win) for the side to move; writes binary records (28 i8 + f32)
import gnubg, os, sys, time, struct
IN=os.environ['IN']; OUT=os.environ['OUT']; PL=int(os.environ.get('PLIES','0'))
ci=gnubg.cubeinfo(1,-1,1); ec=gnubg.evalcontext(0,PL,1,1,0.0)
o=open(OUT,'wb'); t0=time.time(); n=0
for l in open(IN):
    v=list(map(int,l.split()))
    if len(v)<28: continue
    p=v[:24]; on=[0]*25; nr=[0]*25
    for i in range(24):
        if p[i]>0: on[i]=p[i]
        elif p[i]<0: nr[23-i]=-p[i]
    on[24]=v[24]; nr[24]=v[25]
    r=gnubg.evaluate((tuple(nr),tuple(on)),ci,ec)
    o.write(struct.pack('<28bf',*v,r[0])); n+=1
    if n%20000==0: sys.stderr.write('%d %.0fs\n'%(n,time.time()-t0)); o.flush()
o.close(); sys.stderr.write('done %d %.1fs\n'%(n,time.time()-t0))
