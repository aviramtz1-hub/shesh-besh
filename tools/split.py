import sys
src,pre,n=sys.argv[1],sys.argv[2],int(sys.argv[3])
L=open(src).read().split('\n');blocks=[];i=0
while i<len(L):
    if L[i].startswith('D '):
        k=int(L[i].split()[3]); blocks.append('\n'.join(L[i:i+2+k])); i+=2+k
    else: i+=1
for c in range(n): open('%s_%02d.txt'%(pre,c),'w').write('\n'.join(blocks[c::n])+'\n')
print(len(blocks))
