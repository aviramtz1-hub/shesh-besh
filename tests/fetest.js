const L=require('./pagelogic4.js');
(async()=>{
const lines=require('fs').readFileSync('fe_pos100.txt','utf8').trim().split('\n');
const out=[];const t0=Date.now();
for(const l of lines){const v=Int8Array.from(l.split(' ').map(Number));out.push([L.feAfter(v),L.feN2(v),await L.feN3(v,0)].map(x=>x.toFixed(6)).join(' '));}
console.log('js ms',Date.now()-t0,'evals',L.feEvals);
require('fs').writeFileSync('fe_js.txt',out.join('\n')+'\n');
})();
