// ===== fast engine (same rules and numbers as the Rust engine used for training and testing) =====
// A position is an Int8Array(28) in the "mover's frame": the side that just moved / is about to move has the positive
// checkers and moves 23 -> 0 (home = 0..5, enters from the bar at 24-d). [24]=my bar, [25]=opponent bar, [26]=my off, [27]=opponent off.
function fePos(s,p){                   // page state -> frame of player p
  const c=nnCanon(s,p),a=new Int8Array(28);
  for(let i=0;i<24;i++)a[i]=c.pts[i];
  a[24]=c.bar[0];a[25]=c.bar[1];a[26]=c.off[0];a[27]=c.off[1];return a;
}
function feFlip(s){
  const n=new Int8Array(28);
  for(let i=0;i<24;i++)n[i]=-s[23-i];
  n[24]=s[25];n[25]=s[24];n[26]=s[27];n[27]=s[26];return n;
}
function feAllHome(s){if(s[24])return false;for(let i=6;i<24;i++)if(s[i]>0)return false;return true;}
function feStep(s,from,d){             // one die for the side to move; null when not allowed
  if(from===24){
    const t=24-d;if(s[t]<-1)return null;
    const n=s.slice();n[24]--;if(n[t]===-1){n[t]=0;n[25]++;}n[t]++;return n;
  }
  const t=from-d;
  if(t>=0){
    if(s[t]<-1)return null;
    const n=s.slice();n[from]--;if(n[t]===-1){n[t]=0;n[25]++;}n[t]++;return n;
  }
  if(!feAllHome(s))return null;
  if(d>from+1){for(let j=from+1;j<6;j++)if(s[j]>0)return null;}
  const n=s.slice();n[from]--;n[26]++;return n;
}
function feKey(s){let k='';for(let i=0;i<28;i++)k+=String.fromCharCode(s[i]+80);return k;}
// all different end positions of a roll (the mover must use as many dice as possible, and the bigger one if only one fits)
function feTurns(s,a,b){
  const acc=[];let maxu=0;
  const rec=(x,dice,di,used,first)=>{
    if(di===dice.length||x[26]===15){if(used>=maxu){maxu=used;acc.push([x,used,first]);}return;}
    const d=dice[di];let any=false;
    if(x[24]>0){const n=feStep(x,24,d);if(n){any=true;rec(n,dice,di+1,used+1,used?first:d);}}
    else for(let i=0;i<24;i++){if(x[i]>0){const n=feStep(x,i,d);if(n){any=true;rec(n,dice,di+1,used+1,used?first:d);}}}
    if(!any){if(used>=maxu){maxu=used;acc.push([x,used,first]);}}
  };
  if(a===b)rec(s,[a,a,a,a],0,0,0);else{rec(s,[a,b],0,0,0);rec(s,[b,a],0,0,0);}
  let res=acc.filter(r=>r[1]===maxu);
  if(maxu===1&&a!==b){const big=Math.max(a,b);if(res.some(r=>r[2]===big))res=res.filter(r=>r[2]===big);}
  const seen=new Set(),out=[];
  for(const r of res){const k=feKey(r[0]);if(!seen.has(k)){seen.add(k);out.push(r[0]);}}
  return out;
}
function feWon(s){return s[26]===15;}
function feIsBO(s){
  if(s[24]||s[25])return false;
  for(let i=6;i<24;i++)if(s[i]>0)return false;
  for(let i=0;i<18;i++)if(s[i]<0)return false;
  return true;
}
function feBoWin(s){                   // side to move, exact bear-off
  const a=[0,0,0,0,0,0],b=[0,0,0,0,0,0];
  for(let i=0;i<6;i++){a[i]=Math.max(s[i],0);b[i]=Math.max(-s[23-i],0);}
  const dm=boDist(a),dop=boDist(b);
  let w=0,cdf=0;for(let n=1;n<BO_N;n++){cdf+=dop[n-1];w+=dm[n]*(1-cdf);}
  return w;
}
// network value for the side to move
function feHit(s){
  let nb=false;for(let i=0;i<24;i++)if(s[i]===-1){nb=true;break;}
  if(!nb)return 0;
  const bar=s[24];
  const blot=t=>t>=0&&t<24&&s[t]===-1, open=t=>t>=0&&t<24&&s[t]>=-1;
  const mine=[];for(let i=0;i<24;i++)if(s[i]>0)mine.push(i);
  let cnt=0;
  for(let a=1;a<=6;a++)for(let b=a;b<=6;b++){
    let hit=false;
    if(bar>0){
      for(let o=0;o<2&&!hit;o++){
        const d1=o?b:a,d2=o?a:b;
        const e=24-d1;if(!open(e))continue;
        if(blot(e)){hit=true;break;}
        if(bar===1||(a===b&&bar<=2)){
          if(blot(e-d2)&&open(e-d2)){hit=true;break;}
          if(bar===1){for(const i of mine){if(blot(i-d2)){hit=true;break;}}}
        }
      }
    }else{
      for(const i of mine){
        if(a===b){let t=i;for(let k=0;k<4;k++){t-=a;if(!open(t))break;if(blot(t)){hit=true;break;}}}
        else if(blot(i-a)||blot(i-b)||((open(i-a)||open(i-b))&&blot(i-a-b)))hit=true;
        if(hit)break;
      }
    }
    if(hit)cnt+=a===b?1:2;
  }
  return cnt;
}
function fePrime(s){let best=0,run=0;for(let i=0;i<24;i++){if(s[i]>=2){run++;if(run>best)best=run;}else run=0;}return best;}
function feHome(s){let n=0;for(let i=0;i<6;i++)if(s[i]>=2)n++;return n;}
function feBlock(s){
  let back=-1;
  if(s[24]>0)back=24;else{for(let i=23;i>=0;i--)if(s[i]>0){back=i;break;}if(back<0)return 0;}
  let n=0;for(let t=Math.max(back-6,0);t<back;t++)if(s[t]<=-2)n++;
  return n;
}
let FEH=null;
function feV(s){
  feEvals++;
  const h=NN.h,w1=NN.w1;
  if(!FEH||FEH.length!==h)FEH=new Float64Array(h);
  const hid=FEH;for(let j=0;j<h;j++)hid[j]=NN.b1[j];
  let pm=s[24]*25,po=s[25]*25,mw=s[24]>0?24:-1,mb=s[25]>0?-1:99;
  const row=(i,v)=>{const r=i*h;if(v===1){for(let j=0;j<h;j++)hid[j]+=w1[r+j];}else{for(let j=0;j<h;j++)hid[j]+=v*w1[r+j];}};
  for(let i=0;i<24;i++){
    const x=s[i];if(!x)continue;
    let m,base;
    if(x>0){m=x;base=i*8;pm+=x*(i+1);if(i>mw)mw=i;}else{m=-x;base=i*8+4;po+=m*(24-i);if(i<mb)mb=i;}
    row(base,1);if(m>=2)row(base+1,1);if(m>=3)row(base+2,1);if(m>3)row(base+3,(m-3)/2);
  }
  if(s[24]>0)row(192,s[24]/2);
  if(s[25]>0)row(193,s[25]/2);
  if(s[26]>0)row(194,s[26]/15);
  if(s[27]>0)row(195,s[27]/15);
  row(196,pm/200);row(197,po/200);
  if(mw>mb)row(198,1);
  if(NN.nin>=207){
    const f=feFlip(s);
    row(199,feHit(s)/36);row(200,feHit(f)/36);
    row(201,fePrime(s)/6);row(202,fePrime(f)/6);
    row(203,feHome(s)/6);row(204,feHome(f)/6);
    row(205,feBlock(s)/6);row(206,feBlock(f)/6);
    if(NN.nin>207)feExtra(s,f,row);
  }
  let o=NN.b2;const w2=NN.w2;
  for(let j=0;j<h;j++)o+=w2[j]/(1+Math.exp(-hid[j]));
  return 1/(1+Math.exp(-o));
}
let feEvals=0;
// rolls (of 36) with which my rearmost checker gets past every opposing made point in front of it
function feEscapes(s){
  let back=-1;
  if(s[24]>0)back=24;else{for(let i=23;i>=0;i--)if(s[i]>0){back=i;break;}if(back<0)return 36;}
  let lowest=-1;for(let t=0;t<Math.min(back,24);t++)if(s[t]<=-2){lowest=t;break;}
  if(lowest<0)return 36;
  const open=t=>t>=0&&t<24&&s[t]>=-1;
  let cnt=0;
  for(let a=1;a<=6;a++)for(let b=1;b<=6;b++){
    let ok=false;
    if(a===b){let t=back;for(let k=0;k<4;k++){t-=a;if(t<0||!open(t))break;if(t<lowest){ok=true;break;}}}
    else{
      for(let o=0;o<2&&!ok;o++){
        const d1=o?b:a,d2=o?a:b;
        const t1=back-d1;
        if(t1>=0&&open(t1)){if(t1<lowest){ok=true;break;}const t2=t1-d2;if(t2>=0&&open(t2)&&t2<lowest){ok=true;break;}}
      }
    }
    if(ok)cnt++;
  }
  return cnt;
}
function feBlots(s){let n=0;for(let i=0;i<24;i++)if(s[i]===1)n++;return n;}
function feExtra(s,f,row){
  row(207,feEscapes(s)/36);row(208,feEscapes(f)/36);
  row(209,feBlots(s)/8);row(210,feBlots(f)/8);
}
// P(mover wins) after the mover finished its turn in s (mover's frame)
function feAfter(s){
  if(s[26]===15)return 1;
  const f=feFlip(s);
  if(feIsBO(f))return 1-feBoWin(f);
  return 1-feV(f);
}
// for each of the opponent's 21 rolls: its best answer (by the net) -> [weight, opponent's position (its frame), my win chance]
function feOppBest(s){
  const o=feFlip(s),out=[];
  for(const r of ROLLS){
    const ts=feTurns(o,r.a,r.b);let bv=-1,bs=o;
    for(const u of ts){const v=feAfter(u);if(v>bv){bv=v;bs=u;}}
    out.push([r.w,bs,1-bv]);
  }
  return out;
}
function feN2(s){if(s[26]===15)return 1;let e=0;for(const [w,os,v] of feOppBest(s))e+=w*(os[26]===15?0:v);return e;}
function feMyNext(me){                 // I am to move in `me` (my frame): average over my rolls of my best move
  let e=0;
  for(const r of ROLLS){
    const ts=feTurns(me,r.a,r.b);let bv=-1;
    for(const u of ts){const v=feAfter(u);if(v>bv)bv=v;}
    e+=r.w*bv;
  }
  return e;
}
async function feN3(s,yieldEvery){
  if(s[26]===15)return 1;
  let e=0,k=0;
  for(const [w,os] of feOppBest(s)){
    if(os[26]===15)continue;
    e+=w*feMyNext(feFlip(os));
    if(yieldEvery&&(++k%yieldEvery===0))await yieldUI();
  }
  return e;
}
