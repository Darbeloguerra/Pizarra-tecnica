// Reconocimiento de formas y geometría del lápiz. Portado tal cual del boceto "Pizarra Técnica — Rediseño" (Main.dc.html, penKit).
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function plen(p){let l=0;for(let i=1;i<p.length;i++)l+=dist(p[i-1],p[i]);return l;}
function bboxOf(p){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const q of p){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1]);}return{x:x0,y:y0,w:x1-x0,h:y1-y0};}
function resample(p,n){const L=plen(p),step=L/(n-1);const out=[p[0]];let acc=0,prev=p[0];for(let i=1;i<p.length;i++){const cur=p[i];let d=dist(prev,cur);while(acc+d>=step&&d>0){const t=(step-acc)/d;const q=[prev[0]+(cur[0]-prev[0])*t,prev[1]+(cur[1]-prev[1])*t];out.push(q);prev=q;d=dist(prev,cur);acc=0;}acc+=d;prev=cur;}while(out.length<n)out.push(p[p.length-1]);return out.slice(0,n);}
function pdist(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);if(!l)return dist(p,a);return Math.abs(dy*p[0]-dx*p[1]+b[0]*a[1]-b[1]*a[0])/l;}
function soff(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;return(dx*(p[1]-a[1])-dy*(p[0]-a[0]))/l;}
function dp(p,eps){if(p.length<3)return p.slice();let md=0,idx=0;const a=p[0],b=p[p.length-1];for(let i=1;i<p.length-1;i++){const d=pdist(p[i],a,b);if(d>md){md=d;idx=i;}}if(md>eps){const l=dp(p.slice(0,idx+1),eps),r=dp(p.slice(idx),eps);return l.slice(0,-1).concat(r);}return[a,b];}
function turn(a,b,c){const v1=[b[0]-a[0],b[1]-a[1]],v2=[c[0]-b[0],c[1]-b[1]];return Math.abs(Math.atan2(v1[0]*v2[1]-v1[1]*v2[0],v1[0]*v2[0]+v1[1]*v2[1]))*180/Math.PI;}
function shoelace(p){let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a[0]*b[1]-b[0]*a[1];}return Math.abs(s)/2;}
function reversals(p,axis,th=14){let r=0,dir=0,ext=p[0][axis];for(let i=1;i<p.length;i++){const v=p[i][axis];if(!dir){if(Math.abs(v-ext)>th){dir=Math.sign(v-ext);ext=v;}continue;}if(dir>0){if(v>ext)ext=v;else if(ext-v>th){r++;dir=-1;ext=v;}}else{if(v<ext)ext=v;else if(v-ext>th){r++;dir=1;ext=v;}}}return r;}
function smooth(p,w){return p.map((_,i)=>{let x=0,y=0,c=0;for(let d=-w;d<=w;d++){const q=p[Math.min(p.length-1,Math.max(0,i+d))];x+=q[0];y+=q[1];c++;}return[x/c,y/c];});}
function sgnTurn(a,b,c){const v1=[b[0]-a[0],b[1]-a[1]],v2=[c[0]-b[0],c[1]-b[1]];return Math.atan2(v1[0]*v2[1]-v1[1]*v2[0],v1[0]*v2[0]+v1[1]*v2[1])*180/Math.PI;}
function turnStats(sm){const k=3;let tot=0,sharp=0;const a=[];for(let i=k;i<sm.length-k;i+=1){a.push(sgnTurn(sm[i-k],sm[i],sm[i+k]));}
 for(let i=k;i<sm.length-k;i+=k)tot+=sgnTurn(sm[i-k],sm[i],sm[i+k]);
 for(let i=1;i<a.length-1;i++){const v=Math.abs(a[i]);if(v>55&&v>=Math.abs(a[i-1])&&v>=Math.abs(a[i+1])){if(!sharp||true)sharp++;}}
 return{tot,sharp};}
function maxGap(p,cx,cy){const a=p.map(q=>Math.atan2(q[1]-cy,q[0]-cx)).sort((x,y)=>x-y);let g=0;for(let i=1;i<a.length;i++)g=Math.max(g,a[i]-a[i-1]);g=Math.max(g,a[0]+Math.PI*2-a[a.length-1]);return g*180/Math.PI;}
function recognize(raw){
  const pts=raw.filter((q,i)=>i===0||dist(q,raw[i-1])>0.5);
  if(pts.length<4)return null;
  const L=plen(pts),bb=bboxOf(pts),diag=Math.hypot(bb.w,bb.h);
  if(L<30)return{type:'tap'};
  const rs=resample(pts,64);
  const sm=smooth(resample(pts,96),2),ts=turnStats(sm);
  const closed0=dist(pts[0],pts[pts.length-1])<0.25*L;
  if(L>110){const t0=triFit(pts,L,diag);if(t0)return t0;}
  if(L>110&&Math.abs(ts.tot)/360>=0.8&&ts.sharp<=3&&(Math.abs(ts.tot)/360>=1.3||!closed0)){
    const cx=bb.x+bb.w/2,cy=bb.y+bb.h/2,a=Math.max(bb.w/2,1),b=Math.max(bb.h/2,1);
    let dev=0;for(const p of rs)dev+=Math.abs(Math.hypot((p[0]-cx)/a,(p[1]-cy)/b)-1);dev/=rs.length;
    if(dev<0.22&&maxGap(rs,cx,cy)<75)return ellipseOf(cx,cy,a,b);
  }
  const revx=reversals(rs,0),revy=reversals(rs,1);
  if(Math.max(revx,revy)>=4&&L>3.1*diag&&diag<260&&ts.sharp>=4)return{type:'scribble',bb};
  const closed=dist(pts[0],pts[pts.length-1])<0.25*L&&L>110;
  let res=closed?closedShape(rs,bb,diag,L):openShape(pts,L,diag);
  if(L>110&&(res.type==='free'||(!closed&&res.type!=='zig'&&res.type!=='line'))){const t=triFit(pts,L,diag);if(t)return t;}
  return res;
}
function hull(P){P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const lo=[];for(const p of P){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p);}const up=[];for(let i=P.length-1;i>=0;i--){const p=P[i];while(up.length>=2&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p);}lo.pop();up.pop();return lo.concat(up);}
function segd(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l2=dx*dx+dy*dy||1;let t=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l2;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);}
function fitLine(P){let mx=0,my=0;for(const p of P){mx+=p[0];my+=p[1];}mx/=P.length;my/=P.length;let sxx=0,sxy=0,syy=0;for(const p of P){const dx=p[0]-mx,dy=p[1]-my;sxx+=dx*dx;sxy+=dx*dy;syy+=dy*dy;}const th=0.5*Math.atan2(2*sxy,sxx-syy);return{p:[mx,my],d:[Math.cos(th),Math.sin(th)]};}
function isect(l1,l2){const det=l1.d[0]*(-l2.d[1])-l1.d[1]*(-l2.d[0]);if(Math.abs(det)<1e-6)return null;const rx=l2.p[0]-l1.p[0],ry=l2.p[1]-l1.p[1];const t=(rx*(-l2.d[1])-ry*(-l2.d[0]))/det;return[l1.p[0]+l1.d[0]*t,l1.p[1]+l1.d[1]*t];}
function triFit(pts,L,diag){
  if(dist(pts[0],pts[pts.length-1])>0.3*L)return null;
  const r=resample(pts,120),H=hull(r),n=H.length;if(n<3)return null;
  let best=null,ba=0;
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)for(let k=j+1;k<n;k++){const a=shoelace([H[i],H[j],H[k]]);if(a>ba){ba=a;best=[H[i],H[j],H[k]];}}
  if(!best)return null;
  const ha=shoelace(H);if(ba/ha<0.72)return null;
  const E=[[0,1],[1,2],[2,0]],cr=0.16*diag;
  const grp=[[],[],[]];
  for(const p of r){if(best.some(v=>dist(p,v)<cr))continue;let m=1e9,mi=0;E.forEach((e,i)=>{const d=segd(p,best[e[0]],best[e[1]]);if(d<m){m=d;mi=i;}});if(m<0.1*diag)grp[mi].push(p);}
  if(grp.some(g=>g.length<r.length*0.1))return null;
  const ln=grp.map(fitLine);
  const V=[isect(ln[2],ln[0]),isect(ln[0],ln[1]),isect(ln[1],ln[2])];
  if(V.some(v=>!v))return null;
  if(V.some(v=>best.every(b=>dist(v,b)>0.3*diag)))return null;
  const ta=shoelace(V);if(ta/ba>1.5||ta/ba<0.7)return null;
  let tot=0,c=0;for(const p of r){if(V.some(v=>dist(p,v)<cr))continue;let m=1e9;for(let i=0;i<3;i++)m=Math.min(m,segd(p,V[i],V[(i+1)%3]));tot+=m;c++;}
  if(!c||tot/c>0.045*diag)return null;
  return{type:'tri',p:V};
}
function closedShape(rs,bb,diag,L){
  const cx=bb.x+bb.w/2,cy=bb.y+bb.h/2,a=Math.max(bb.w/2,1),b=Math.max(bb.h/2,1);
  let dev=0;for(const p of rs)dev+=Math.abs(Math.hypot((p[0]-cx)/a,(p[1]-cy)/b)-1);dev/=rs.length;
  const N=rs.length,k=4,cand=[];
  for(let i=0;i<N;i++){const p0=rs[(i-k+N)%N],p1=rs[i],p2=rs[(i+k)%N];cand.push({i,ang:turn(p0,p1,p2)});}
  let corners=[];
  for(let j=0;j<N;j++){const c=cand[j];if(c.ang<48)continue;let ok=true;for(let d=-k;d<=k;d++){const o=cand[(j+d+N)%N];if(o.ang>c.ang||(o.ang===c.ang&&d<0)){ok=false;break;}}if(ok)corners.push(c);}
  const cp=corners.map(c=>rs[c.i]);
  const r2=shoelace(rs)/Math.max(bb.w*bb.h,1);
  if(r2>0.87)return{type:'rect',x:bb.x,y:bb.y,w:bb.w,h:bb.h};
  const n=cp.length;
  const ratio=n>=3?shoelace(cp)/Math.max(bb.w*bb.h,1):0;
  if(dev<0.12&&n<=4&&!(n===4&&ratio>0.7))return ellipseOf(cx,cy,a,b);
  if(n===3)return{type:'tri',p:cp};
  if(n===4){if(ratio>0.7)return{type:'rect',x:bb.x,y:bb.y,w:bb.w,h:bb.h};if(ratio>0.33&&ratio<0.67)return{type:'diamond',cx,cy,rx:a,ry:b};return{type:'rect',x:bb.x,y:bb.y,w:bb.w,h:bb.h};}
  if(dev<0.17)return ellipseOf(cx,cy,a,b);
  if(n>=5&&n<=8){if(r2>0.72)return{type:'rect',x:bb.x,y:bb.y,w:bb.w,h:bb.h};}
  return{type:'free'};
}
function ellipseOf(cx,cy,a,b){if(Math.abs(a-b)/Math.max(a,b)<0.2){const r=(a+b)/2;return{type:'ellipse',cx,cy,rx:r,ry:r,circle:true};}return{type:'ellipse',cx,cy,rx:a,ry:b};}
function openShape(pts,L,diag){
  let sp=dp(pts,Math.max(5,0.03*diag)),removed=0;
  while(removed<2&&sp.length>=3){const n=sp.length;const last=dist(sp[n-2],sp[n-1]);if(last<0.22*L&&turn(sp[n-3],sp[n-2],sp[n-1])>100){sp.pop();removed++;}else break;}
  let body=pts;
  if(removed){const v=sp[sp.length-1];let ix=pts.findIndex(q=>dist(q,v)<7);if(ix<0)ix=pts.indexOf(v);body=ix>3?pts.slice(0,ix+1):pts;}
  const head=removed>0&&body!==pts;
  const s=body[0],e=body[body.length-1],c=dist(s,e);
  if(c<30)return{type:'free'};
  const r60=resample(body,60),offs=r60.map(p=>soff(p,s,e));
  const maxdev=Math.max(...offs.map(Math.abs));
  const flips=reversals(offs.map(o=>[0,o]),1,Math.max(4,0.04*c));
  if(flips>=3&&c>90&&maxdev<0.45*c)return{type:'zig',s,e,head};
  if(maxdev/c<0.075)return{type:'line',s,e,head};
  const B=resample(body,41)[20],C=[2*B[0]-0.5*(s[0]+e[0]),2*B[1]-0.5*(s[1]+e[1])];
  const cur=[];for(let i=0;i<=40;i++){const t=i/40,u=1-t;cur.push([u*u*s[0]+2*u*t*C[0]+t*t*e[0],u*u*s[1]+2*u*t*C[1]+t*t*e[1]]);}
  let err=0;const r24=resample(body,24);for(const p of r24){let m=1e9;for(const q of cur)m=Math.min(m,dist(p,q));err+=m;}err/=r24.length;
  if(err<0.07*c)return{type:'curve',s,c:C,e,head};
  return{type:'free'};
}


    const rotP=(p,c,deg)=>{const r=deg*Math.PI/180,co=Math.cos(r),si=Math.sin(r),x=p[0]-c[0],y=p[1]-c[1];return[c[0]+x*co-y*si,c[1]+x*si+y*co];};
    const rotKinds=['rect','ellipse','diamond','rtri'];
    const CS=[[-1,-1],[1,-1],[1,1],[-1,1]];
    const lbox=(s)=>{if(s.type==='rtri')return{cx:s.cx,cy:s.cy,w:s.w,h:s.h};if(s.type==='rect')return{cx:s.x+s.w/2,cy:s.y+s.h/2,w:s.w,h:s.h};if(s.type==='ellipse'||s.type==='diamond')return{cx:s.cx,cy:s.cy,w:s.rx*2,h:s.ry*2};return null;};
    const rtriLocal=(s)=>{const c=s.corner||0;return[CS[c],CS[(c+1)%4],CS[(c+3)%4]].map(q=>[s.cx+q[0]*s.w/2,s.cy+q[1]*s.h/2]);};
    const polyOf=(s)=>{
      if(s.type==='rect')return[[s.x,s.y],[s.x+s.w,s.y],[s.x+s.w,s.y+s.h],[s.x,s.y+s.h]];
      if(s.type==='diamond')return[[s.cx,s.cy-s.ry],[s.cx+s.rx,s.cy],[s.cx,s.cy+s.ry],[s.cx-s.rx,s.cy]];
      if(s.type==='rtri')return rtriLocal(s);
      return null;};
    const bbOf=(s)=>{
      if(rotKinds.includes(s.type)){const l=lbox(s),c=[l.cx,l.cy],rot=s.rot||0;
        if(s.type==='ellipse'){const r=rot*Math.PI/180,hx=Math.hypot(s.rx*Math.cos(r),s.ry*Math.sin(r)),hy=Math.hypot(s.rx*Math.sin(r),s.ry*Math.cos(r));return{x:l.cx-hx,y:l.cy-hy,w:hx*2,h:hy*2};}
        return bboxOf(polyOf(s).map(p=>rotP(p,c,rot)));}
      if(s.type==='line'||s.type==='zig')return bboxOf([s.s,s.e]);
      if(s.type==='curve')return bboxOf([s.s,s.c,s.e]);
      if(s.type==='free')return bboxOf(s.pts);
      return{x:0,y:0,w:0,h:0};};
    const shift=(s,dx,dy)=>{const m=p=>[p[0]+dx,p[1]+dy];if(s.s){s.s=m(s.s);s.e=m(s.e);if(s.c)s.c=m(s.c);}if(s.type==='rect'){s.x+=dx;s.y+=dy;}if(s.type==='ellipse'||s.type==='diamond'||s.type==='rtri'){s.cx+=dx;s.cy+=dy;}if(s.type==='free')s.pts=s.pts.map(m);};
    const area=(s)=>{if(s.type==='rect')return s.w*s.h;if(s.type==='ellipse')return Math.PI*s.rx*s.ry;if(s.type==='diamond')return 2*s.rx*s.ry;if(s.type==='rtri')return s.w*s.h/2;return 0;};
    const inside=(s,q)=>{
      if(s.rot&&rotKinds.includes(s.type)){const l=lbox(s);q=rotP(q,[l.cx,l.cy],-s.rot);}
      if(s.type==='rect')return q[0]>=s.x&&q[0]<=s.x+s.w&&q[1]>=s.y&&q[1]<=s.y+s.h;
      if(s.type==='ellipse')return Math.pow((q[0]-s.cx)/s.rx,2)+Math.pow((q[1]-s.cy)/s.ry,2)<=1;
      if(s.type==='diamond')return Math.abs(q[0]-s.cx)/s.rx+Math.abs(q[1]-s.cy)/s.ry<=1;
      if(s.type==='rtri'){let c=false;const p=rtriLocal(s);for(let i=0,j=p.length-1;i<p.length;j=i++){if((p[i][1]>q[1])!==(p[j][1]>q[1])&&q[0]<(p[j][0]-p[i][0])*(q[1]-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;}return c;}
      return false;};
    const isZone=s=>rotKinds.includes(s.type);
    const isLine=s=>['line','curve','zig'].includes(s.type);
    const zigD=(s)=>{const dx=s.e[0]-s.s[0],dy=s.e[1]-s.s[1],L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,nx=-uy,ny=ux,amp=8,wl=22,end=Math.max(0,L-(s.arrow?10:0));
      let d='M'+s.s[0]+' '+s.s[1];let t=wl/2,k=1;while(t<end){d+=' L'+(s.s[0]+ux*t+nx*amp*k).toFixed(1)+' '+(s.s[1]+uy*t+ny*amp*k).toFixed(1);k=-k;t+=wl/2;}
      return d+' L'+(s.s[0]+ux*end).toFixed(1)+' '+(s.s[1]+uy*end).toFixed(1);};
    const f1=v=>(v/10).toFixed(1).replace('.',',').replace(',0','');
    const NAMES={rtri:'triángulo rectángulo',line:'línea',curve:'flecha curva',zig:'zigzag',rect:'rectángulo',ellipse:'elipse',diamond:'rombo'};
    const build=(r,pts,ctx)=>{
      const {sn,spt,grid,open,id}=ctx;let s=null,msg='';
      const arrow=!!r.head||open==='arrow';
      if(r.type==='line'){let [a,b]=[r.s,r.e];const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);let ang=Math.atan2(dy,dx)*180/Math.PI,snapped=false;
        for(const k of[-180,-135,-90,-45,0,45,90,135,180])if(Math.abs(ang-k)<7){ang=k;snapped=true;}
        if(snapped){const rad=ang*Math.PI/180;b=[a[0]+L*Math.cos(rad),a[1]+L*Math.sin(rad)];}
        s={id,type:'line',s:spt(a),e:spt(b),arrow};msg=(arrow?'Flecha recta':'Línea recta')+(snapped?' · alineada a '+(Math.abs(ang)%90===0?'los ejes':'45°'):'');}
      else if(r.type==='curve'){s={id,type:'curve',s:spt(r.s),c:spt(r.c),e:spt(r.e),arrow};msg=(arrow?'Flecha curva':'Línea curva')+' suavizada';}
      else if(r.type==='zig'){s={id,type:'zig',s:spt(r.s),e:spt(r.e),arrow};msg=(arrow?'Flecha':'Línea')+' en zigzag';}
      else if(r.type==='rect'){const x=sn(r.x,0),y=sn(r.y,1);s={id,type:'rect',x,y,w:Math.max(grid*2,sn(r.x+r.w,0)-x),h:Math.max(grid*2,sn(r.y+r.h,1)-y),eii:true};msg='Rectángulo → zona '+f1(s.w)+' × '+f1(s.h)+' m';}
      else if(r.type==='ellipse'){const rx=Math.max(grid,Math.round(r.rx/grid)*grid),ry=r.circle?rx:Math.max(grid,Math.round(r.ry/grid)*grid);const c=spt([r.cx,r.cy]);s={id,type:'ellipse',cx:c[0],cy:c[1],rx,ry,eii:false,circle:!!r.circle};msg=(r.circle?'Círculo':'Elipse')+' perfecto → marca';}
      else if(r.type==='diamond'){const c=spt([r.cx,r.cy]);s={id,type:'diamond',cx:c[0],cy:c[1],rx:Math.max(grid,Math.round(r.rx/grid)*grid),ry:Math.max(grid,Math.round(r.ry/grid)*grid),eii:false};msg='Rombo perfeccionado → marca';}
      else if(r.type==='tri'){
        const bb=bboxOf(r.p),cs=[[bb.x,bb.y],[bb.x+bb.w,bb.y],[bb.x+bb.w,bb.y+bb.h],[bb.x,bb.y+bb.h]];
        let best=0,bd=1e9;r.p.forEach((v,i)=>{const A=r.p[(i+1)%3],B=r.p[(i+2)%3];const a1=[A[0]-v[0],A[1]-v[1]],b1=[B[0]-v[0],B[1]-v[1]];const ang=Math.acos(Math.max(-1,Math.min(1,(a1[0]*b1[0]+a1[1]*b1[1])/((Math.hypot(a1[0],a1[1])*Math.hypot(b1[0],b1[1]))||1))))*180/Math.PI;if(Math.abs(ang-90)<bd){bd=Math.abs(ang-90);best=i;}});
        const V=r.p[best];let c=0,cd=1e9;cs.forEach((q,i)=>{const d=Math.hypot(q[0]-V[0],q[1]-V[1]);if(d<cd){cd=d;c=i;}});
        const a=spt([bb.x,bb.y]),b=spt([bb.x+bb.w,bb.y+bb.h]),w=Math.max(grid*2,b[0]-a[0]),h=Math.max(grid*2,b[1]-a[1]);
        s={id,type:'rtri',cx:a[0]+w/2,cy:a[1]+h/2,w,h,corner:c,eii:false};msg='Triángulo rectángulo (90°) perfeccionado → marca';}
      else {const q=resample(pts,Math.min(60,pts.length));s={id,type:'free',pts:q};msg='No lo reconozco: lo dejo a mano alzada.';}
      return{s,msg};};
export const penKit = {recognize,resample,plen,bboxOf,rotP,rotKinds,lbox,rtriLocal,polyOf,bbOf,shift,area,inside,isZone,isLine,zigD,f1,NAMES,build,CS};
export default penKit;
