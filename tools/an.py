import sys,glob
names=['net1','net2 (game)','hard']
rows=[]
for fn in sys.argv[1:]:
    for l in open(fn):
        x=l.split()
        if len(x)<10: continue
        be,bw=float(x[4]),float(x[5])
        picks=[tuple(map(float,p.split(','))) for p in x[6:9]]
        rows.append((be,bw,picks,x))
n=len(rows); print('decisions',n)
for j,nm in enumerate(names):
    le=[r[0]-r[2][j][0] for r in rows]; lw=[r[1]-r[2][j][1] for r in rows]
    print('%-12s equity loss/decision %.4f  win%%-loss/decision %.3f  | errors >0.04:%5.1f%%  >0.08:%5.1f%%  >0.16 (blunders):%5.2f%%  | win-prob errs >2%%:%5.1f%% >5%%:%5.2f%%'%(
      nm,sum(le)/n,100*sum(lw)/n,100*sum(e>0.04 for e in le)/n,100*sum(e>0.08 for e in le)/n,100*sum(e>0.16 for e in le)/n,100*sum(e>0.02 for e in lw)/n,100*sum(e>0.05 for e in lw)/n))
