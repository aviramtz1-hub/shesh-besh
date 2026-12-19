// ===== Aviv: a drawn character (no photos), with gestures =====
// canvas 200 x 300: head around (100,80), shoulders at y 150, feet at y 292
const AVC={SK:'#f3caab',SKS:'#e2aa8a',SKO:'#a8735a',HAIR:'#6b4a33',HAIRD:'#46301f',HAIRL:'#94704e',BROW:'#4a3222',
  IRIS:'#7b8a6c',IRISD:'#4c5842',LIP:'#c07a6e',TEE:'#e2563b',TEED:'#b83d27',TEEL:'#f07a5f',SH:'#2f3b57',SHD:'#1b243b',SOCK:'#ffffff'};
// gestures: face, arms (elbow, hand, hand shape, hand angle, in front of the head?), body and motion
const AV_G={
 idle:     {label:'רגיל',      face:{eyes:['n','n'],brows:'calm',mouth:'soft'},
            L:{e:[62,186],h:[60,214],t:'relax',a:0},R:{e:[138,186],h:[140,214],t:'relax',a:0}},
 think:    {label:'חושב',      face:{eyes:[{k:'n',ox:-3,oy:-3},{k:'n',ox:-3,oy:-3}],brows:'think',mouth:'side'},
            L:{e:[76,196],h:[92,128],t:'fist',a:180,front:1},R:{e:[136,190],h:[100,190],t:'relax',a:-80,front:1},headTilt:-5,x:'qmark'},
 happy:    {label:'שמח',       face:{eyes:['happy','happy'],brows:'up',mouth:'smile',blush:1},
            L:{e:[58,186],h:[52,212],t:'relax',a:12},R:{e:[142,186],h:[148,212],t:'relax',a:-12},anim:'hop'},
 cheer:    {label:'צוהל',      face:{eyes:['happy','happy'],brows:'up',mouth:'big',blush:1},
            L:{e:[46,120],h:[36,80],t:'open',a:200},R:{e:[154,120],h:[164,80],t:'open',a:160},anim:'jump',x:'sparkle'},
 fistpump: {label:'יש!',       face:{eyes:[{k:'n',lid:.35},{k:'n',lid:.35}],brows:'det',mouth:'grit',blush:1},
            L:{e:[64,184],h:[88,170],t:'fist',a:-70,front:1},R:{e:[156,124],h:[152,84],t:'fist',a:175},anim:'pump',arm:'R'},
 facepalm: {label:'יד למצח',   face:{eyes:['closed','closed'],brows:'sad',mouth:'grimace'},
            L:{e:[42,138],h:[80,74],t:'flat',a:-128,front:1},R:{e:[138,186],h:[140,214],t:'relax',a:0},headTilt:6,anim:'nono'},
 sad:      {label:'מבואס',     face:{eyes:[{k:'n',oy:3,lid:.45},{k:'n',oy:3,lid:.45}],brows:'sad',mouth:'frown',tear:1},
            L:{e:[68,188],h:[80,214],t:'relax',a:-20},R:{e:[132,188],h:[120,214],t:'relax',a:20},headTilt:7,lift:4,anim:'slump'},
 ohno:     {label:'אוי לא!',   face:{eyes:['w','w'],brows:'worry',mouth:'O',sweat:1},
            L:{e:[40,116],h:[66,52],t:'flat',a:130,front:1},R:{e:[160,116],h:[134,52],t:'flat',a:-130,front:1},anim:'shake'},
 surprised:{label:'מופתע',     face:{eyes:['w','w'],brows:'high',mouth:'o'},
            L:{e:[50,170],h:[42,132],t:'flat',a:190},R:{e:[150,170],h:[158,132],t:'flat',a:170},lift:-3},
 shrug:    {label:'מושך בכתפיים',face:{eyes:[{k:'n',ox:2,oy:-2},{k:'n',ox:2,oy:-2}],brows:'shrug',mouth:'flat'},
            L:{e:[50,180],h:[30,164],t:'palm',a:-110},R:{e:[150,180],h:[170,164],t:'palm',a:110},shrug:1},
 thumbsup: {label:'אגודל',     face:{eyes:['n','happy'],brows:'up',mouth:'smile',blush:1},
            L:{e:[62,186],h:[60,214],t:'relax',a:0},R:{e:[154,182],h:[152,146],t:'thumb',a:0},x:'sparkle'},
 clap:     {label:'מוחא כפיים', face:{eyes:['happy','happy'],brows:'up',mouth:'grin',blush:1},
            L:{e:[64,190],h:[94,160],t:'flat',a:-100,front:1},R:{e:[136,190],h:[106,160],t:'flat',a:100,front:1},anim:'clap'},
 crossed:  {label:'כועס קצת',  face:{eyes:[{k:'n',ox:4,lid:.4},{k:'n',ox:4,lid:.4}],brows:'cross',mouth:'pout'},
            L:{e:[60,186],h:[124,176],t:'fist',a:-90,front:1},R:{e:[140,190],h:[76,182],t:'fist',a:90,front:1},headTilt:-4},
 proud:    {label:'גאה',       face:{eyes:[{k:'n',lid:.4},{k:'n',lid:.4}],brows:'smug',mouth:'smirk'},
            L:{e:[40,184],h:[66,208],t:'fist',a:-60},R:{e:[160,184],h:[134,208],t:'fist',a:60},lift:-2},
 laugh:    {label:'צוחק',      face:{eyes:['sq','sq'],brows:'up',mouth:'laugh',blush:1,joy:1},
            L:{e:[60,190],h:[86,200],t:'relax',a:-60,front:1},R:{e:[140,190],h:[114,200],t:'relax',a:60,front:1},anim:'giggle'},
 worried:  {label:'מודאג',     face:{eyes:[{k:'n',oy:1},{k:'n',oy:1}],brows:'worry',mouth:'wobble',sweat:1},
            L:{e:[70,190],h:[95,136],t:'flat',a:-160,front:1},R:{e:[130,190],h:[105,136],t:'flat',a:160,front:1}},
 wave:     {label:'מנופף',     face:{eyes:['n','n'],brows:'up',mouth:'grin'},
            L:{e:[62,186],h:[60,214],t:'relax',a:0},R:{e:[160,130],h:[164,92],t:'open',a:175},anim:'wave',arm:'R'}
};
// the old expression names used around the game
const AV_MAP={neutral:'idle',think:'think',surprised:'surprised',happy:'happy',cheer:'cheer',sad:'sad',worried:'worried'};
const avG=n=>AV_G[n]?n:(AV_MAP[n]||'idle');
function sparkle(x,y,s,c){return `<path d="M${x} ${y-s} L${x+s*.28} ${y-s*.28} L${x+s} ${y} L${x+s*.28} ${y+s*.28} L${x} ${y+s} L${x-s*.28} ${y+s*.28} L${x-s} ${y} L${x-s*.28} ${y-s*.28} Z" fill="${c}"/>`;}

function avEye(cx,cy,E,u,side){
  if(typeof E==='string')E={k:E};
  const A=AVC,ink='#2b1d14';
  if(E.k==='happy')return `<path d="M${cx-9} ${cy+3} Q${cx} ${cy-9} ${cx+9} ${cy+3}" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>`;
  if(E.k==='closed')return `<path d="M${cx-9} ${cy} Q${cx} ${cy+6} ${cx+9} ${cy}" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`;
  if(E.k==='sq'){const d=side<0?1:-1;return `<path d="M${cx-8*d} ${cy-6} L${cx+7*d} ${cy} L${cx-8*d} ${cy+6}" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;}
  const big=E.k==='w',w=big?11.5:10,h=big?9.5:7.2,ox=E.ox||0,oy=E.oy||0,ir=big?4.6:5.4;
  const out=`M${cx-w} ${cy} Q${cx} ${cy-h*1.45} ${cx+w} ${cy} Q${cx} ${cy+h*1.2} ${cx-w} ${cy}Z`;
  const lid=E.lid?`<path d="M${cx-w-1} ${cy+1} Q${cx} ${cy-h*1.6} ${cx+w+1} ${cy+1} L${cx+w+1} ${cy-h*1.5+h*2.6*E.lid} Q${cx} ${cy-h*1.5+h*2.6*E.lid-3} ${cx-w-1} ${cy-h*1.5+h*2.6*E.lid}Z" fill="${A.SK}"/><path d="M${cx-w} ${cy-h*1.5+h*2.6*E.lid+.5} Q${cx} ${cy-h*1.5+h*2.6*E.lid-2.5} ${cx+w} ${cy-h*1.5+h*2.6*E.lid+.5}" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>`:'';
  return `<g class="blink"><path d="${out}" fill="#fff"/><clipPath id="ec${u}${side}"><path d="${out}"/></clipPath>
    <g clip-path="url(#ec${u}${side})"><circle cx="${cx+ox}" cy="${cy+oy}" r="${ir}" fill="${A.IRIS}" stroke="${A.IRISD}" stroke-width="1.3"/><circle cx="${cx+ox}" cy="${cy+oy}" r="${big?1.9:2.5}" fill="#120c08"/><circle cx="${cx+ox-1.7}" cy="${cy+oy-1.9}" r="1.4" fill="#fff"/></g>
    <path d="M${cx-w} ${cy} Q${cx} ${cy-h*1.45} ${cx+w} ${cy}" fill="none" stroke="${ink}" stroke-width="2.3" stroke-linecap="round"/>
    <path d="M${cx-w*.8} ${cy+h*.95} Q${cx} ${cy+h*1.25} ${cx+w*.8} ${cy+h*.95}" fill="none" stroke="${A.SKO}" stroke-width=".8" opacity=".5"/>${lid}</g>`;
}
const AV_BROWS={
  calm:  [[74,70,84,67,94,69],[106,69,116,67,126,70]],
  think: [[74,71,84,69,94,70],[106,66,116,61,126,65]],
  up:    [[74,66,84,61,94,64],[106,64,116,61,126,66]],
  high:  [[74,62,84,56,94,60],[106,60,116,56,126,62]],
  det:   [[74,67,85,69,95,74],[105,74,115,69,126,67]],
  sad:   [[74,73,84,71,94,65],[106,65,116,71,126,73]],
  worry: [[74,70,84,67,95,62],[105,62,116,67,126,70]],
  shrug: [[74,64,84,60,94,63],[106,67,116,66,126,68]],
  cross: [[74,68,85,70,95,75],[105,75,115,70,126,68]],
  smug:  [[74,70,84,69,94,70],[106,65,116,61,126,64]]
};
function avMouth(m){
  const L=AVC.LIP,dk='#7e2b27';
  switch(m){
    case 'soft': return `<path d="M91 111 Q100 116 109 111" fill="none" stroke="${L}" stroke-width="2.6" stroke-linecap="round"/>`;
    case 'smile':return `<path d="M86 108 Q100 121 114 108" fill="none" stroke="${L}" stroke-width="2.8" stroke-linecap="round"/><path d="M85 107 l-2 -2 M115 107 l2 -2" stroke="${L}" stroke-width="1.6" stroke-linecap="round"/>`;
    case 'grin': return `<path d="M85 106 Q100 126 115 106 Q100 110 85 106Z" fill="${dk}"/><path d="M87 107 Q100 111 113 107 L111.5 110.5 Q100 114 88.5 110.5Z" fill="#fff"/><ellipse cx="100" cy="118" rx="6.5" ry="3" fill="#e4757a"/>`;
    case 'big':  return `<path d="M82 103 Q100 136 118 103 Q100 108 82 103Z" fill="${dk}"/><path d="M84.5 104.5 Q100 109 115.5 104.5 L113.5 109 Q100 113.5 86.5 109Z" fill="#fff"/><ellipse cx="100" cy="124" rx="9" ry="4.4" fill="#e4757a"/>`;
    case 'laugh':return `<path d="M80 103 Q100 138 120 103 Q100 109 80 103Z" fill="${dk}"/><path d="M82.5 104.5 Q100 110 117.5 104.5 L115.5 109.5 Q100 114 84.5 109.5Z" fill="#fff"/><ellipse cx="100" cy="126" rx="10" ry="5" fill="#e4757a"/>`;
    case 'o':    return `<ellipse cx="100" cy="114" rx="6" ry="7.6" fill="${dk}"/><ellipse cx="100" cy="117.5" rx="3.4" ry="2.4" fill="#d9666a"/>`;
    case 'O':    return `<ellipse cx="100" cy="116" rx="9" ry="12" fill="${dk}"/><ellipse cx="100" cy="122" rx="5.4" ry="3.6" fill="#d9666a"/><path d="M93 106.5 Q100 104 107 106.5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    case 'frown':return `<path d="M89 117 Q100 107 111 117" fill="none" stroke="${L}" stroke-width="2.8" stroke-linecap="round"/>`;
    case 'flat': return `<path d="M91 113 Q100 114.5 109 112" fill="none" stroke="${L}" stroke-width="2.6" stroke-linecap="round"/>`;
    case 'side': return `<path d="M92 115 Q102 113 110 108" fill="none" stroke="${L}" stroke-width="2.6" stroke-linecap="round"/>`;
    case 'smirk':return `<path d="M89 112 Q102 117 113 106" fill="none" stroke="${L}" stroke-width="2.8" stroke-linecap="round"/><path d="M113 106 l2.5 -1" stroke="${L}" stroke-width="1.6" stroke-linecap="round"/>`;
    case 'grit': return `<path d="M84 106 Q100 124 116 106 Q100 111 84 106Z" fill="#fff" stroke="${dk}" stroke-width="2" stroke-linejoin="round"/><path d="M86 109.5 Q100 115 114 109.5" stroke="#c9bdb5" stroke-width="1.2" fill="none"/><path d="M93 108 L93.5 115 M100 109 L100 116.5 M107 108 L106.5 115" stroke="#c9bdb5" stroke-width="1"/>`;
    case 'grimace':return `<rect x="87" y="108" width="26" height="10" rx="4.5" fill="#fff" stroke="${dk}" stroke-width="2"/><path d="M87.5 113 H112.5 M93.5 108.5 V117.5 M100 108.5 V117.5 M106.5 108.5 V117.5" stroke="#bfb2aa" stroke-width="1"/>`;
    case 'pout': return `<path d="M93 115 Q100 109.5 107 115" fill="none" stroke="${L}" stroke-width="2.8" stroke-linecap="round"/><path d="M95 117 Q100 120 105 117" fill="none" stroke="${L}" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`;
    case 'wobble':return `<path d="M88 115 Q94 109 100 113 Q106 117 112 111" fill="none" stroke="${L}" stroke-width="2.6" stroke-linecap="round"/>`;
  }
  return '';
}
// one hand: wrist at (0,0), fingers toward +y, then rotated by a degrees; m=-1 mirrors (thumb side)
function avHand(x,y,t,a,m){
  const A=AVC,f=`fill="${A.SK}" stroke="${A.SKO}" stroke-width="1.3" stroke-linejoin="round"`;
  const cap=(x1,y1,x2,y2,w)=>`<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${A.SKO}" stroke-width="${w+2.6}" stroke-linecap="round"/><path d="M${x1} ${y1} L${x2} ${y2}" stroke="${A.SK}" stroke-width="${w}" stroke-linecap="round"/>`;
  let g='';
  if(t==='thumb'){
    // a fist held upright with the thumb up (drawn in screen space)
    return `<g transform="translate(${x} ${y})">${cap(-1,-6,-1,-21,5.6)}<rect x="-10" y="-8" width="19" height="17" rx="6.5" ${f}/><path d="M-6 -2 H5 M-6 2.6 H5 M-6 7 H4" stroke="${A.SKO}" stroke-width="1" opacity=".7"/></g>`;
  }
  if(t==='fist'){
    g=`<rect x="-9.5" y="-2" width="19" height="17" rx="6.5" ${f}/><path d="M-4 13 V9 M0 14 V10 M4 13 V9" stroke="${A.SKO}" stroke-width="1.1" stroke-linecap="round"/><path d="M8 3 Q2 9 -4 8" fill="none" stroke="${A.SKO}" stroke-width="1.3" stroke-linecap="round"/>`;
  }else if(t==='open'){
    g=cap(-5.6,11,-9,23,4.4)+cap(-1.9,12,-2.4,26,4.4)+cap(1.9,12,3,26,4.4)+cap(5.6,11,8.6,22,4.2)+cap(7,3,15,10,4.4)+`<rect x="-8.5" y="-1" width="17" height="15" rx="5.5" ${f}/>`;
  }else if(t==='flat'){
    g=cap(-5.3,11,-6.2,24,4.4)+cap(-1.8,12,-1.9,26.5,4.4)+cap(1.8,12,2.2,26,4.4)+cap(5.3,11,6.4,23,4.2)+cap(7,3,13,11,4.4)+`<rect x="-8.5" y="-1" width="17" height="15" rx="5.5" ${f}/>`;
  }else if(t==='palm'){
    // palm up, fingers spread a little to the side
    g=`<path d="M-8 0 Q-9 12 -2 16 L10 16 Q14 14 12 10 L9 0Z" ${f}/>`+cap(2,15,14,17,4.2)+cap(3,11,16,12,4.2)+cap(3,7,15,6.6,4)+cap(-6,4,-11,-3,4.2);
  }else{ // relax
    g=`<path d="M-8 -1 Q-9.5 13 -6 21 Q0 26 6 21 Q9.5 13 8 -1Z" ${f}/><path d="M-3 13 L-3.4 21 M1 14 L1 23 M4.5 13 L4.8 20.5" stroke="${A.SKO}" stroke-width="1" stroke-linecap="round" opacity=".7"/>`+cap(7.5,3,11,13,4);
  }
  return `<g transform="translate(${x} ${y}) rotate(${a}) scale(${m} 1)">${g}</g>`;
}
function avArm(sx,sy,S,u,m,anim){
  const A=AVC,e=S.e,h=S.h;
  const pts=`${sx},${sy} ${e[0]},${e[1]} ${h[0]},${h[1]}`;
  const k=.46,sl=`${sx},${sy} ${sx+(e[0]-sx)*k},${sy+(e[1]-sy)*k}`;
  let g=`<polyline points="${pts}" fill="none" stroke="${A.SKO}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${pts}" fill="none" stroke="url(#sk${u})" stroke-width="11.4" stroke-linecap="round" stroke-linejoin="round"/>${avHand(h[0],h[1],S.t,S.a,m)}<polyline points="${sl}" fill="none" stroke="${KIT!=='tee'?'rgba(0,0,0,.25)':A.TEED}" stroke-width="22.5" stroke-linecap="round"/><polyline points="${sl}" fill="none" stroke="${KIT==='tee'?`url(#te${u})`:(KITS[KIT].stripes?`url(#ks${u})`:KITS[KIT].solid)}" stroke-width="20" stroke-linecap="round"/>${KIT!=='tee'&&KITS[KIT].band&&m===1?`<polyline points="${sx+(e[0]-sx)*.25},${sy+(e[1]-sy)*.25} ${sx+(e[0]-sx)*.38},${sy+(e[1]-sy)*.38}" stroke="#ffd23f" stroke-width="21" fill="none"/>`:''}`;
  if(anim==='wave')g+=`<animateTransform attributeName="transform" type="rotate" values="0 ${e[0]} ${e[1]};-14 ${e[0]} ${e[1]};8 ${e[0]} ${e[1]};-14 ${e[0]} ${e[1]};0 ${e[0]} ${e[1]}" dur="1.1s" repeatCount="indefinite"/>`;
  if(anim==='pump')g+=`<animateTransform attributeName="transform" type="translate" values="0 0;0 -7;0 0" dur=".5s" repeatCount="indefinite"/>`;
  if(anim==='clapL')g+=`<animateTransform attributeName="transform" type="translate" values="-5 1;1 0;-5 1" dur=".36s" repeatCount="indefinite"/>`;
  if(anim==='clapR')g+=`<animateTransform attributeName="transform" type="translate" values="5 1;-1 0;5 1" dur=".36s" repeatCount="indefinite"/>`;
  return `<g>${g}</g>`;
}
function avHead(P,u){
  const A=AVC,F=P.face,b=AV_BROWS[F.brows]||AV_BROWS.calm;
  const brow=q=>`<path d="M${q[0]} ${q[1]} Q${q[2]} ${q[3]} ${q[4]} ${q[5]}" fill="none" stroke="${A.BROW}" stroke-width="4" stroke-linecap="round"/>`;
  return `${hairBack(u)}
    <ellipse cx="61" cy="88" rx="7.5" ry="11.5" fill="url(#sk${u})" stroke="${A.SKO}" stroke-width="1.2"/><path d="M60 82 Q64 88 60 95" stroke="${A.SKS}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <ellipse cx="139" cy="88" rx="7.5" ry="11.5" fill="url(#sk${u})" stroke="${A.SKO}" stroke-width="1.2"/><path d="M140 82 Q136 88 140 95" stroke="${A.SKS}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M62 76 C62 48 80 37 100 37 C120 37 138 48 138 76 C138 104 126 126 100 131 C74 126 62 104 62 76Z" fill="url(#sk${u})" stroke="${A.SKO}" stroke-width="1.3"/>
    <path d="M78 124 Q100 138 122 124 Q100 133 78 124Z" fill="${A.SKS}" opacity=".45"/>
    <ellipse cx="78" cy="100" rx="9" ry="6" fill="#ec9a86" opacity="${F.blush?.42:.2}"/><ellipse cx="122" cy="100" rx="9" ry="6" fill="#ec9a86" opacity="${F.blush?.42:.2}"/>
    ${hairFront(u)}
    ${brow(b[0])}${brow(b[1])}
    ${avEye(84,86,F.eyes[0],u,-1)}${avEye(116,86,F.eyes[1],u,1)}
    <path d="M100 88 Q96.5 100 99 103 Q102.5 104.5 105.5 101" fill="none" stroke="${A.SKO}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="102" cy="101.5" rx="4" ry="2.2" fill="${A.SKS}" opacity=".5"/>
    ${avMouth(F.mouth)}
    ${F.tear?`<path d="M80 94 Q75 104 80 109 Q85 104 80 94Z" fill="#8cc8ff" stroke="#3f88cf" stroke-width="1"/>`:''}
    ${F.joy?`<path d="M72 92 Q66 98 70 103" stroke="#8cc8ff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M128 92 Q134 98 130 103" stroke="#8cc8ff" stroke-width="3" fill="none" stroke-linecap="round"/>`:''}
    ${F.sweat?`<path d="M136 54 Q131 63 136 67 Q141 63 136 54Z" fill="#a9dcff" stroke="#4a95d6" stroke-width="1"/>`:''}`;
}
// the whole character (markup for a 200 x 300 view box); uid keeps ids unique on the page
function avivBody(name,uid){
  const n=avG(name),P=AV_G[n],A=AVC,u=uid,lift=P.lift||0,sh=P.shrug?-7:0;
  const defs=`<defs>
    <radialGradient id="sk${u}" cx=".42" cy=".32" r=".85"><stop offset="0" stop-color="#fbdcc3"/><stop offset=".6" stop-color="${A.SK}"/><stop offset="1" stop-color="#e0a888"/></radialGradient>
    <linearGradient id="skl${u}" x1="0" x2="1"><stop offset="0" stop-color="#e2b290"/><stop offset=".45" stop-color="#f6d3b6"/><stop offset="1" stop-color="#d9a883"/></linearGradient>
    <linearGradient id="hr${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a6747"/><stop offset=".55" stop-color="${A.HAIR}"/><stop offset="1" stop-color="#4f3725"/></linearGradient>
    <linearGradient id="te${u}" x1="0" x2="1"><stop offset="0" stop-color="#c9452d"/><stop offset=".4" stop-color="#ea6247"/><stop offset="1" stop-color="#c9452d"/></linearGradient>
    <linearGradient id="sh${u}" x1="0" x2="1"><stop offset="0" stop-color="#273250"/><stop offset=".5" stop-color="#37476b"/><stop offset="1" stop-color="#273250"/></linearGradient>
    <pattern id="ks${u}" patternUnits="userSpaceOnUse" width="20" height="20" x="-3"><rect width="20" height="20" fill="${(KITS[KIT]||{}).stripes?KITS[KIT].stripes[1]:'#fff'}"/><rect width="10" height="20" fill="${(KITS[KIT]||{}).stripes?KITS[KIT].stripes[0]:'#fff'}"/></pattern>
    <linearGradient id="kshade${u}" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".16"/><stop offset=".35" stop-color="#000" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>
    <radialGradient id="gr${u}"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  </defs>`;
  const shoe=x=>`<path d="M${x-14} 292 Q${x-15} 278 ${x-5} 277 L${x+7} 277 Q${x+14} 284 ${x+16} 290 Q${x+17} 294 ${x+12} 294 L${x-12} 294 Q${x-14} 294 ${x-14} 292Z" fill="#f6f6f6" stroke="#7d828c" stroke-width="1.3"/><path d="M${x-14} 290 H${x+17}" stroke="#3d7bd1" stroke-width="3.4"/><rect x="${x-14}" y="292" width="31" height="4.4" rx="2.2" fill="#c9cdd4" stroke="#7d828c" stroke-width="1"/><path d="M${x-2} 279 l6 2 M${x} 283 l6 2" stroke="#7d828c" stroke-width="1.3" stroke-linecap="round"/>`;
  const legs=`<rect x="78" y="226" width="14" height="54" rx="6" fill="url(#skl${u})" stroke="${A.SKO}" stroke-width="1"/><rect x="108" y="226" width="14" height="54" rx="6" fill="url(#skl${u})" stroke="${A.SKO}" stroke-width="1"/>
    <rect x="77" y="260" width="16" height="20" rx="5" fill="${KIT!=='tee'?KITS[KIT].socks:A.SOCK}" stroke="#c9ced6"/><rect x="107" y="260" width="16" height="20" rx="5" fill="${KIT!=='tee'?KITS[KIT].socks:A.SOCK}" stroke="#c9ced6"/>${shoe(84)}${shoe(116)}`;
  const K=KITS[KIT]||KITS.tee,kit=KIT!=='tee';
  const shirtFill=kit?(K.stripes?`url(#ks${u})`:K.solid):`url(#te${u})`;
  const torso=`<path d="M71 198 L69 240 Q84 247 98 240 L100 208 L102 208 L104 240 Q118 247 131 240 L129 198Z" fill="${kit?K.shorts:`url(#sh${u})`}"/>
    <path d="M100 208 L100 239 M69 235 Q84 242 98.5 235 M104 235 Q118 242 131 235" stroke="${A.SHD}" stroke-width="1.5" fill="none" opacity=".7"/>
    <path d="M90 118 V${146+sh} Q100 154 110 ${146+sh} V118Z" fill="url(#skl${u})"/>
    <path d="M68 ${142+sh} L88 ${138+sh} Q100 158 112 ${138+sh} L132 ${142+sh} L135 205 Q100 214 65 205Z" fill="${shirtFill}" stroke="${kit?'rgba(0,0,0,.18)':'none'}"/>
    ${kit?`<path d="M68 ${142+sh} L88 ${138+sh} Q100 158 112 ${138+sh} L132 ${142+sh} L135 205 Q100 214 65 205Z" fill="url(#kshade${u})"/>`:`<path d="M80 170 Q86 182 82 200 M120 168 Q114 182 118 200 M98 178 Q102 190 100 204" stroke="#a83a26" stroke-width="1.6" fill="none" opacity=".4" stroke-linecap="round"/>`}
    <path d="M88 ${138+sh} Q100 158 112 ${138+sh}" fill="none" stroke="${kit?K.trim:A.TEEL}" stroke-width="3.6" stroke-linecap="round"/>
    ${kit?`<path d="M66 204 Q100 213 134 204" stroke="${K.trim}" stroke-width="2.4" fill="none" opacity=".8"/>
      <text x="100" y="${190}" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="26" fill="${K.numFill}" stroke="${K.numStroke}" stroke-width="1.6" paint-order="stroke">${K.num}</text>
      ${K.stars?[86,100,114].map(x=>`<path d="M${x} 151 l1.6 3.4 3.7.4-2.8 2.5.8 3.6-3.3-1.9-3.3 1.9.8-3.6-2.8-2.5 3.7-.4z" fill="#e8b923" stroke="#9b7410" stroke-width=".5"/>`).join(''):''}
      <path d="M71 198 L69 240 Q84 247 98 240 L100 208 L102 208 L104 240 Q118 247 131 240 L129 198Z" fill="${K.shorts}"/><path d="M100 208 L100 239" stroke="${K.shortsD}" stroke-width="1.5"/>`:''}`;
  const sL=[72,150+sh],sR=[128,150+sh];
  const armL=avArm(sL[0],sL[1],P.L,u,1,P.anim==='clap'?'clapL':(P.arm==='L'?P.anim:'')),armR=avArm(sR[0],sR[1],P.R,u,-1,P.anim==='clap'?'clapR':(P.arm==='R'?P.anim:''));
  const head=`<g transform="translate(0 ${P.shrug?4:0}) rotate(${P.headTilt||0} 100 135)">${avHead(P,u)}</g>`;
  let extra='';
  if(P.x==='sparkle')extra=sparkle(28,40,9,'#ffd34d')+sparkle(172,52,7,'#ffd34d')+sparkle(160,22,5,'#ffe48a');
  if(P.x==='qmark')extra=`<text x="150" y="44" font-size="30" font-weight="700" font-family="Rubik,Arial,sans-serif" fill="#3d7bd1" opacity=".85">?</text>`;
  const back=(P.L.front?'':armL)+(P.R.front?'':armR),front=(P.L.front?armL:'')+(P.R.front?armR:'');
  return defs+`<g class="av-${n}" transform="translate(0 ${lift})"><ellipse cx="100" cy="295" rx="48" ry="6" fill="url(#gr${u})"/>${legs}${torso}${back}${head}${front}${extra}</g>`;
}
let avUid=0;
let LOOK={style:'side'};
function hairBack(u){
  const A=AVC,st=LOOK.style;
  if(st==='afro')return `<circle cx="100" cy="66" r="56" fill="${A.HAIRD}"/>`;
  if(st==='long')return `<path d="M54 86 C44 40 72 18 100 18 C128 18 156 40 146 86 L150 140 Q130 150 118 134 L118 96 L82 96 L82 134 Q70 150 50 140Z" fill="${A.HAIRD}"/>`;
  if(st==='curly')return `<path d="M56 88 C44 44 70 18 100 18 C130 18 156 44 144 88 C138 72 122 64 100 64 C78 64 62 72 56 88Z" fill="${A.HAIRD}"/>`;
  if(st==='side')return `<path d="M58 84 C50 46 70 24 100 23 C132 22 150 46 142 84 C136 70 120 62 100 62 C80 62 64 70 58 84Z" fill="${A.HAIRD}"/>`;
  return '';
}
function hairFront(u){
  const A=AVC,st=LOOK.style,f=`fill="url(#hr${u})" stroke="${A.HAIRD}" stroke-width="1" stroke-linejoin="round"`;
  let h='';
  if(st==='side')h=`<path d="M59 80 C53 48 70 25 99 24 C130 23 148 46 141 80 C140 72 137 66 133 61 C128 64 121 65 114 63 C116 59 116 55 115 51 C107 59 94 63 81 63 C85 59 87 55 87 51 C80 57 71 62 64 64 C61 69 60 74 59 80Z" ${f}/><path d="M76 33 C88 26 104 25 118 29" stroke="${A.HAIRL}" stroke-width="3.6" fill="none" stroke-linecap="round" opacity=".7"/>`;
  else if(st==='curly'){const c=[[66,58,11],[76,44,12],[90,36,12],[106,34,12],[121,40,12],[133,52,11],[138,66,9],[62,70,8],[84,52,9],[100,48,9],[116,52,9]];h=c.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" ${f}/>`).join('')+c.slice(0,6).map(([x,y,r])=>`<path d="M${x-r*.5} ${y-r*.2} q${r*.5} -${r*.6} ${r} 0" stroke="${A.HAIRL}" stroke-width="2" fill="none" opacity=".7"/>`).join('');}
  else if(st==='afro')h=`<path d="M58 78 C56 52 76 40 100 40 C124 40 144 52 142 78 C134 64 118 58 100 58 C82 58 66 64 58 78Z" ${f}/>`;
  else if(st==='buzz')h=`<path d="M62 74 C62 46 80 36 100 36 C120 36 138 46 138 74 C130 60 116 54 100 54 C84 54 70 60 62 74Z" ${f} opacity=".92"/>`;
  else if(st==='mohawk')h=`<path d="M64 72 C64 50 80 40 100 40 C120 40 136 50 136 72 C128 60 116 56 100 56 C84 56 72 60 64 72Z" fill="${A.HAIRD}" opacity=".35"/><path d="M88 58 C86 40 90 22 98 12 C102 22 108 18 112 10 C114 26 114 42 112 58 C104 54 96 54 88 58Z" ${f}/>`;
  else if(st==='spiky')h=`<path d="M60 78 L58 56 L68 60 L66 38 L80 48 L84 26 L96 42 L104 22 L112 42 L124 28 L124 50 L138 44 L134 62 L142 66 L140 78 C130 64 116 58 100 58 C84 58 70 64 60 78Z" ${f}/>`;
  else if(st==='bun')h=`<circle cx="100" cy="22" r="14" ${f}/><path d="M60 78 C56 48 76 34 100 34 C124 34 144 48 140 78 C132 62 116 56 100 56 C84 56 68 62 60 78Z" ${f}/><path d="M86 30 Q100 38 114 30" stroke="${LOOK.band||'#fff'}" stroke-width="4" fill="none"/>`;
  else if(st==='long')h=`<path d="M58 82 C54 48 74 30 100 30 C126 30 146 48 142 82 C136 66 120 58 100 58 C80 58 64 66 58 82Z" ${f}/>`;
  if(LOOK.headband)h+=`<path d="M61 66 Q100 50 139 66" stroke="${LOOK.headband}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  if(LOOK.freckles)h+=[[76,98],[80,102],[73,103],[124,98],[120,102],[127,103]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.2" fill="#b86a4a" opacity=".7"/>`).join('');
  return h;
}
function ballAt(x,y){return `<g transform="translate(${x} ${y})"><circle r="13" fill="#fff" stroke="#333" stroke-width="1.4"/><path d="M0 -5 L4.8 -1.5 L3 4 L-3 4 L-4.8 -1.5Z" fill="#222"/><path d="M0 -5 L0 -12.5 M4.8 -1.5 L11.8 -4 M3 4 L7.5 10 M-3 4 L-7.5 10 M-4.8 -1.5 L-11.8 -4" stroke="#333" stroke-width="1.2"/></g>`;}

// football kits (national colours only: no crests, no makers' logos)
const KITS={
  tee:  {name:'החולצה של היום'},
  arg:  {name:'ארגנטינה – בית',stripes:['#75aadb','#ffffff'],sleeve:'stripe',trim:'#1f2b5b',shorts:'#1c1d26',shortsD:'#0d0e14',socks:'#ffffff',num:'10',numFill:'#1f2b5b',numStroke:'#ffffff'},
  argc: {name:'ארגנטינה – קפטן',stripes:['#75aadb','#ffffff'],sleeve:'stripe',trim:'#1f2b5b',shorts:'#1c1d26',shortsD:'#0d0e14',socks:'#ffffff',num:'10',numFill:'#1f2b5b',numStroke:'#ffffff',band:1,stars:3},
  por:  {name:'פורטוגל',solid:'#c8102e',solidD:'#8f0a20',sleeve:'solid',trim:'#046a38',shorts:'#046a38',shortsD:'#023d20',socks:'#c8102e',num:'7',numFill:'#f3d26b',numStroke:'#046a38'},
  arga: {name:'ארגנטינה – חוץ',solid:'#22306a',solidD:'#151e48',sleeve:'solid',trim:'#75aadb',shorts:'#22306a',shortsD:'#151e48',socks:'#22306a',num:'10',numFill:'#75aadb',numStroke:'#ffffff'}
};
let KIT='tee';
const AVC0={...AVC};
const AV_ANIM={jump:'aj',pump:'ap',nono:'an',slump:'as',shake:'ak',clap:'ac',giggle:'ag',wave:'',hop:'ah'};
// head and shoulders in a round frame (small player card on wide screens, setup dialog)


const SK=(a,b,c)=>({SK:a,SKS:b,SKO:c});
const HR=(a,b,c,br)=>({HAIR:a,HAIRD:b,HAIRL:c,BROW:br||b});
const EY=(a,b)=>({IRIS:a,IRISD:b});



// the two characters of a game against the computer: Aviv, and his rival ("Dad")
const CHARS={
  aviv:{name:'אביב',kit:'argc',look:{style:'side',c:{}}},
  dad: {name:'אבא',kit:'por',look:{style:'spiky',c:{...SK('#efc4a0','#dca784','#a77656'),...HR('#232a3d','#121726','#3d4866'),...EY('#4a3a2a','#2a1f14')}}}
};
function useChar(who){const c=CHARS[who]||CHARS.aviv;for(const k in AVC0)AVC[k]=AVC0[k];Object.assign(AVC,c.look.c||{});LOOK=c.look;KIT=c.kit;return c;}
function figBody(who,name,uid){useChar(who);return avivBody(name,uid);}
function figFull(who,expr){const c=useChar(who),n=avG(expr);return `<svg class="fig ${AV_ANIM[AV_G[n].anim]||''}" viewBox="0 0 200 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${c.name}, ${AV_G[n].label}">${avivBody(n,++avUid)}</svg>`;}
function figFace(who,expr){
  const c=useChar(who),n=avG(expr),id='fc'+(++avUid),bg=who==='dad'?'#f6d9d3':'#d7e8f6';
  return `<svg viewBox="46 14 108 112" class="facefig ${AV_ANIM[AV_G[n].anim]||''}" aria-hidden="true"><defs><clipPath id="${id}"><circle cx="100" cy="70" r="55"/></clipPath></defs><g clip-path="url(#${id})"><rect x="40" y="6" width="120" height="134" fill="${bg}"/>${avivBody(n,avUid)}</g><circle cx="100" cy="70" r="54.3" fill="none" stroke="rgba(0,0,0,.22)" stroke-width="1.6"/></svg>`;
}
function figCard(who,expr){
  const n=avG(expr);useChar(who);
  return `<svg viewBox="16 14 168 188" class="fullfig ${AV_ANIM[AV_G[n].anim]||''}" aria-hidden="true">${avivBody(n,++avUid)}</svg>${figFace(who,expr)}`;
}
function avivFull(expr){return figFull('aviv',expr);}
function avivFace(expr){return figFace('aviv',expr);}
function avivCard(expr){return figCard('aviv',expr);}
function avivBust(expr){return figFace('aviv',expr);}
