import sys
rows=[]
for fn in sys.argv[1:]:
    for l in open(fn):
        x=l.split()
        if len(x)<10: continue
        bw=float(x[5]); n2=tuple(map(float,x[7].split(','))); pos=list(map(int,x[9].split(',')))
        p=pos[:24]
        mymax=max([i for i in range(24) if p[i]>0]+[24 if pos[24] else -1]); opmin=min([i for i in range(24) if p[i]<0]+[-1 if pos[25] else 99])
        cont=mymax>opmin
        bear=not cont and mymax<6
        ph='bearoff' if bear else ('race' if not cont else 'contact')
        rows.append((bw-n2[1],ph,x))
import collections
c=collections.defaultdict(list)
for r in rows: c[r[1]].append(r[0])
for k,v in c.items(): print(k,len(v),'mean win%% loss %.3f  >2%%: %.1f%%  >5%%: %.2f%%'%(100*sum(v)/len(v),100*sum(e>0.02 for e in v)/len(v),100*sum(e>0.05 for e in v)/len(v)))
rows.sort(key=lambda r:-r[0])
for r in rows[:12]: print('%.3f'%r[0],r[1],r[2][0],r[2][1],r[2][9])
