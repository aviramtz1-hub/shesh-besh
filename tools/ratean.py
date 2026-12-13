import sys,glob
PTS=[[0.3,100],[1,90],[2,78],[4,55],[8,30],[14,12],[25,3]]
def score(L):
    if L<=PTS[0][0]: return 100
    for i in range(1,len(PTS)):
        x0,y0=PTS[i-1];x1,y1=PTS[i]
        if L<=x1: return round(y0+(y1-y0)*(L-x0)/(x1-x0))
    return 1
pre=sys.argv[1]; names=sys.argv[2].split(',')
G=[];E=[];B0=[]
for c in range(14):
    res=open('%s_%02d.res'%(pre,c)).read().split('\n'); rate=open('%s_%02d.rate'%(pre,c)).read().split('\n')
    for r,e in zip(res,rate):
        if not r.strip(): continue
        x=r.split(); bw=float(x[5])
        G.append([max(0,100*(bw-float(p.split(',')[1]))) for p in x[6:9]]); E.append([float(v) for v in e.split()])
        if len(x)>10: B0.append(100*(bw-float(x[10].split(',')[1])))
n=len(G); print('decisions',n)
for j,nm in enumerate(names):
    g=[a[j] for a in G]; e=[a[j] for a in E]
    sg=[score(v) for v in g]; se=[score(v) for v in e]
    d=[abs(a-b) for a,b in zip(sg,se)]
    big=sum(x>=15 for x in d)/n
    print('%-7s gnubg loss %.2f  engine loss %.2f | score gnubg %.1f engine %.1f | mean |score diff| %.1f, diff>=15: %.1f%%, diff>=30: %.1f%%'%(nm,sum(g)/n,sum(e)/n,sum(sg)/n,sum(se)/n,sum(d)/n,100*big,100*sum(x>=30 for x in d)/n))
if B0: print('gnubg 0-ply own pick: mean win-pp loss %.3f, >2pp %.2f%%'%(sum(B0)/len(B0),100*sum(x>2 for x in B0)/len(B0)))
