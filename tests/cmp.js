const L=require('./pagelogic.js');
let seed=7;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
const out=[];
for(let g=0;g<60;g++){
  let s=L.initialState(),p=g%2;
  for(let t=0;t<200;t++){
    const a=1+Math.floor(rnd()*6),b=1+Math.floor(rnd()*6);
    const c=L.nnCanon(s,p);
    const turns=L.aiTurns(s,p,a===b?[a,a,a,a]:[a,b]);
    out.push(c.pts.join(' ')+' '+c.bar.join(' ')+' '+c.off.join(' ')+' '+a+' '+b+'\t'+L.nnV(c).toFixed(6)+' '+turns.length);
    if(L.memo.size>100000)L.memo.clear();
    s=turns[Math.floor(rnd()*turns.length)].s;
    if(s.off[p]===15)break;p=1-p;
  }
}
require('fs').writeFileSync('cmp_js.txt',out.join('\n'));
console.log(out.length);
