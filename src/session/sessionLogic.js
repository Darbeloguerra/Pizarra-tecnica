export function buildView(st, set, env) {
const D = env.D;
const INK='#14231B', D1='#0A3320', D2='#0B6B45', MUT='#5B6B62', SOFT='#E4F1EA', BD='#AEB9B2', FONT='Outfit,system-ui,sans-serif';
const hex2=(h)=>{ const m=/^#?([0-9a-f]{6})$/i.exec(h||''); const v=m?parseInt(m[1],16):0x0B6B45; return [v>>16,(v>>8)&255,v&255]; };
const mixW=(h,t)=>{ const c=hex2(h); return '#'+c.map((x)=>Math.round(x+(255-x)*t).toString(16).padStart(2,'0')).join(''); };
// Color de la hoja = color principal del equipo (el verde por defecto). Solo cambia la hoja; la interfaz sigue en verde.
const AC=(env.club&&env.club.color1)||D2, ACS=mixW(AC,.9), ACL=mixW(AC,.95), ACM=mixW(AC,.78);
const TC={y:'#eab308',r:'#dc2626',g:'#22c55e',c:'#e2e8f0',k:'#7c3aed'}, TN={y:'Amarillo',r:'Rojo',g:'Verde',c:'Comodín',k:'Portero'};
const TXT={y:INK,r:'#fff',g:INK,c:INK,k:'#fff'}, RING={y:'#16a34a',g:'#16a34a',c:'#16a34a',r:'#dc2626',k:'#64748b'};
const TEAMS=['y','r','g','c','k'];
const LINES=['PT','LAT','CT','MC','EXT','DEL'], LN={PT:'Porteros',LAT:'Laterales',CT:'Centrales',MC:'Mediocentros',EXT:'Extremos',DEL:'Delanteros'};
const LORD={PT:0,LAT:1,CT:2,MC:3,EXT:4,DEL:5};
const SORD={d:0,p:1,f:2,l:3}, SNAME={d:'Disponible',p:'Parcial',f:'Fuera',l:'Lesión'};
const GAP=8, MAXC={h:{L:2,M:3},v:{L:2,M:2}}, AV={h:680,v:1003};
// ---------- estado
const orient=st.orient??'h', sess=(st.sess??[null,null,null,null]).map((x)=>(x!=null&&D.lib[x])?x:null), n=sess.length, des=st.des??[true,false,false,false,false,false];
const princ=st.princ??[n-1], tasks=sess.map((x)=>x==null?-1:x).concat([-1,-1,-1,-1,-1,-1]), tab=st.tab??'plantilla';
const sel=Math.max(0,Math.min(st.sel??0,n-1)), statusOv=st.status??{}, msg=st.msg??'';
const libS=st.libS??{};
const xS=st.xS??{};
const XK=[['norms','Normas'],['cues','Consignas'],['important','Importante'],['variant','Variante']];
const exOf=(id)=>{ const b=(D.lib[id]&&D.lib[id].ex)||{}, o=xS[id]||{}; const r={}; XK.forEach(([k])=>{ r[k]=o[k]!==undefined?o[k]:(b[k]||''); }); return r; };
const players=D.players.map((p)=>({d:p[0],name:p[1],line:p[2],s:statusOv[p[0]]??p[3],why:p[4],base:p[3]}));
const byD={}; players.forEach((p)=>{byD[p.d]=p;});
const short=(nm)=>{const a=nm.split(' ');return a.length<2?nm:a[0][0]+'. '+a.slice(1).join(' ');};
const okP=(p)=>p&&(p.s==='d'||p.s==='p');
const NOL=({id:-1,t:'Tarea sin elegir',tipo:'',min:10,serie:'',pausa:'',esp:'',o:[],d:[],desc:'',norm:'',parts:[],var:'',area:[260,145,590,450],goals:[0,0],seed:1,mix:0,slots:{y:[],r:[],g:[],c:[],k:[]},assign:{y:[],r:[],g:[],c:[],k:[]},posOn:false});
const LIB=(id)=>{ if(id==null||id<0||!D.lib[id]) return NOL; const l=D.lib[id]; if(!xS[id]) return l; const e=exOf(id); const ps=XK.map(([k,lb])=>({l:lb,t:String(e[k]||'').replace(/\s+/g,' ').trim().slice(0,400)})).filter((x)=>x.t); return {...l,parts:ps,norm:ps.map((x)=>x.l+'. '+x.t).join(' ')}; };
const CT=(l,tm)=>{ const o=l&&l.tcol&&l.tcol[tm]; return o||{c:TC[tm],t:TXT[tm],n:TN[tm],ring:RING[tm]}; };
const eiiOf=(l)=>{ if(l.eii!=null) return l.eii; const m=String(l.esp).match(/(\d+)\D+(\d+)/); const n=l.slots.y.length+l.slots.r.length+(l.slots.g||[]).length+l.slots.c.length; return m&&n?Math.round(m[1]*m[2]/n):0; };
const slotsOf=(id)=>{ if(id==null||id<0||!D.lib[id]) return {slots:NOL.slots,posOn:false}; const o=libS[id];return o?{...o,slots:{g:[],...o.slots}}:{slots:{g:[],...D.lib[id].slots},posOn:D.lib[id].posOn};};
const asgAll=[]; for(let i=0;i<6;i++){ const s=slotsOf(tasks[i]).slots, raw=st.asg&&st.asg[i], o={};
  TEAMS.forEach((tm)=>{o[tm]=s[tm].map((_,k)=>{ let v=raw?(raw[tm]||[])[k]:(LIB(tasks[i]).assign[tm]||[])[k]; v=(v==null?null:v); return okP(byD[v])?v:null; });});
  asgAll.push(o); }
const mkAll=[]; for(let i=0;i<6;i++){ let o=st.mk&&st.mk[i]; if(!o){ o={}; if(!st.mk){ const a=LIB(tasks[i]).assign; TEAMS.forEach((tm)=>(a[tm]||[]).forEach((d)=>{ if(d!=null&&okP(byD[d])) o[d]=tm; })); } }
  const r={}; Object.keys(o).forEach((d)=>{ if(okP(byD[d])) r[d]=o[d]; }); mkAll.push(r); }
// Copia "en bruto" (sin filtrar por disponibilidad): lo asignado a quien queda fuera se conserva y vuelve si recupera su estado.
const asgRaw=[]; for(let i=0;i<6;i++){ const s=slotsOf(tasks[i]).slots, raw=st.asg&&st.asg[i], o={};
  TEAMS.forEach((tm)=>{o[tm]=s[tm].map((_,k)=>{ const v=raw?(raw[tm]||[])[k]:(LIB(tasks[i]).assign[tm]||[])[k]; return v==null?null:v; });}); asgRaw.push(o); }
const mkRaw=[]; for(let i=0;i<6;i++){ let o=st.mk&&st.mk[i]; if(!o){ o={}; if(!st.mk){ const a=LIB(tasks[i]).assign; TEAMS.forEach((tm)=>(a[tm]||[]).forEach((d)=>{ if(d!=null) o[d]=tm; })); } } mkRaw.push({...o}); }
const parseS=(l)=>{ const m=String(l.serie||'').match(/(\d+)\s*×\s*(\d+)/), q=String(l.pausa||''), a=q.match(/(\d+)\s*′/), b=q.match(/(\d+)\s*″/); return {s:m?+m[1]:1,m:m?+m[2]:(l.min||10),p:(a?+a[1]*60:0)+(b?+b[1]:0)}; };
const cfgSt=st.cfg??[];
const CF=(i)=>{ const base=parseS(LIB(tasks[i])), o=cfgSt[i]||{}; const c={s:o.s??base.s,m:o.m??base.m,p:o.p??base.p}; c.tot=c.s*c.m; return c; };
const fmtP=(p)=>p<=0?'sin pausa':(p>=60?Math.floor(p/60)+'′'+(p%60?' '+(p%60)+'″':''):p+'″');
const setCf=(i,k,v)=>{ const na=Array.from({length:6},(_,q)=>({...CF(q)})); na[i][k]=v; set({cfg:na.map((c)=>({s:c.s,m:c.m,p:c.p}))}); };
const rotS=st.rotS??{};
const rotOf=(id)=>{ if(id==null||id<0||!D.lib[id]) return ''; const v=rotS[id]; return v!=null?(v==='h'?'':v):(D.lib[id].rot||''); };
const taskObj=(i)=>{const l=LIB(tasks[i]),sl=slotsOf(tasks[i]);return {i,empty:i<sess.length&&sess[i]==null,l,slots:sl.slots,posOn:sl.posOn,asg:asgAll[i],des:des[i],rot:rotOf(tasks[i])};};
const TO=[0,1,2,3,4,5].map(taskObj);
// ---------- motor de reparto (simétrico, sin bloqueos)
const est=(t,fs,w)=>Math.max(1,Math.ceil(t.length*fs*0.56/Math.max(w,1)+0.05));
const nest=(l,fs,w)=>(l.parts||[]).reduce((a,p)=>a+est(p.l+'. '+p.t,fs,w),0);
const GP=5;
const LV=[{chips:1,fM:10,fL:10.5,lht:13.3,row:12.5,mF:{L:175,M:110},mW:{L:190,M:112}},
 {chips:0,fM:10,fL:10.5,lht:13.3,row:12.5,mF:{L:160,M:96},mW:{L:170,M:100}},
 {chips:0,fM:9.5,fL:10,lht:12.6,row:11.5,mF:{L:145,M:84},mW:{L:150,M:90}},
 {chips:0,fM:9,fL:9.5,lht:12,row:11,mF:{L:125,M:68},mW:{L:130,M:80}},
 {chips:0,fM:8.5,fL:9,lht:11.4,row:10.5,mF:{L:60,M:44},mW:{L:80,M:70}}];
const comps=(k,maxc)=>{ if(k===0) return [{r:[],imb:0}]; const out=[], seen={};
  for(let r=Math.ceil(k/maxc);r<=k;r++){ const base=Math.floor(k/r), ex=k%r, arr=[]; for(let i=0;i<r;i++) arr.push(base+(i<ex?1:0)); const key=arr.join(); if(!seen[key]){seen[key]=1; out.push({r:arr,imb:Math.max(...arr)-Math.min(...arr)});} }
  return out; };
const rowNeed=(kd,c,ids,cw,lv,DS)=>{
  const V=LV[lv], W=(cw-GAP*(c-1))/c, L=kd==='L', pad=L?9:8, wide=c===1, fs=L?V.fL:V.fM, lht=V.lht;
  const fw=Math.round((W-2*pad)*0.4), iw=wide?W-2*pad-fw-10:W-2*pad;
  const dl=Math.min(L?5:4,Math.max(...ids.map((j)=>est(TO[j].l.desc,fs,iw)))), nl=Math.min(7,Math.max(...ids.map((j)=>nest(TO[j].l,fs,iw))));
  const rows=Math.max(1,...ids.filter((j)=>DS[j]).map((j)=>{const q=TO[j].slots;return Math.max(q.y.length,q.r.length,(q.g||[]).length,q.c.length+q.k.length);}));
  const anyD=ids.some((j)=>DS[j]), th=anyD?16+rows*V.row:20, tH=L?19:16, chH=V.chips?19:0, nb=V.chips?1:0;
  const text=17+tH+chH+dl*lht+nl*lht+th;
  const gaps=(wide?4:6)+nb-1+ (V.chips?0:0);
  const nblk=(wide?(V.chips?6:5):(V.chips?7:6))-(nl>0?0:1);
  let need;
  if(wide) need=Math.max(text+(nblk-1)*GP+2*pad,V.mW[kd]+2*pad);
  else need=text+(nblk-1)*GP+2*pad+V.mF[kd];
  return {W,L,pad,wide,fw,iw,dl,nl,th,tH,chH,nblk,lv,lht,fs,V,need:Math.ceil(need)};
};
const plan=(nn,pr,or,ds)=>{
  const cw=(or==='h'?1123-250:794-222)-32;
  const m=[]; for(let i=0;i<nn;i++) if(pr.indexOf(i)<0) m.push(i);
  const pp=pr.filter((i)=>i<nn).sort((a,b)=>a-b);
  if(nn===0) return {ok:false,why:'vacío'};
  for(let lv=0;lv<LV.length;lv++){
    let best=null;
    for(const lp of comps(pp.length,MAXC[or].L)) for(const mp of comps(m.length,MAXC[or].M)){
      const rowsL=[],rowsM=[]; let ix=pp.slice(); lp.r.forEach((c)=>{rowsL.push({kd:'L',c,ids:ix.slice(0,c)});ix=ix.slice(c);});
      ix=m.slice(); mp.r.forEach((c)=>{rowsM.push({kd:'M',c,ids:ix.slice(0,c)});ix=ix.slice(c);});
      const mFirst=pp.length&&m.length&&pp[0]>m[0], rows=mFirst?rowsM.concat(rowsL):rowsL.concat(rowsM);
      rows.forEach((r)=>{r.g=rowNeed(r.kd,r.c,r.ids,cw,lv,ds);});
      const need=rows.reduce((a,r)=>a+r.g.need,0)+GAP*(rows.length-1);
      if(need<=AV[or]){ const sc=[lp.imb+mp.imb,rows.length,-(m.length?Math.max(...mp.r):0)];
        if(!best||sc[0]<best.sc[0]||(sc[0]===best.sc[0]&&(sc[1]<best.sc[1]||(sc[1]===best.sc[1]&&sc[2]<best.sc[2])))) best={sc,rows,need}; }
    }
    if(best){ const rows=best.rows, extra=AV[or]-best.need, tot=rows.reduce((a,r)=>a+r.g.need,0);
      let used=0; rows.forEach((r)=>{r.h=r.g.need+Math.floor(extra*r.g.need/tot);used+=r.h;});
      rows[rows.length-1].h+=AV[or]-used-GAP*(rows.length-1);
      return {ok:true,rows,lv}; }
  }
  return {ok:false,why:'cabe'};
};
const WHY={cabe:'Esa combinación no cabe en una hoja A4 ni con la letra compacta. Quita una tarea.',vacío:'Hace falta al menos 1 tarea.'};
const tryCfg=(c,extra)=>{ let r=plan(c.n,c.princ,c.orient,c.des);
  if(r.ok){ set({...c,...(extra||{}),msg:'',msgOk:true}); return; }
  const sp=c.princ.slice().sort((a,b)=>a-b);
  for(let k=sp.length-1;k>=0;k--){ const np=sp.slice(sp.length-k); if(plan(c.n,np,c.orient,c.des).ok){ set({...c,princ:np,...(extra||{}),msg:'Con todas esas listas de equipos no caben '+sp.length+' principal'+(sp.length===1?'':'es')+': he dejado '+k+'. Si prefieres mantenerlos, quita la lista de equipos en alguna tarea.',msgOk:true}); return; } }
  set({msg:WHY.cabe,msgOk:false}); };
// Los huecos finales sin tarea no reservan espacio en la hoja: el resto de tareas ocupa todo el folio (se siguen eligiendo en la pestaña 2).
let nP=n; while(nP>1&&sess[nP-1]==null) nP--;
const P=plan(nP,princ,orient,des);
// ---------- campo
const rngOf=(seed)=>{let a=(seed*2654435761)>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};};
const fieldOf=(o,bw,bh,dm,idx)=>{
  const l=o.l, [x0,y0,aw,ah]=l.area, ar=bw/bh;
  // Si la tarea se diseñó en ½ campo (editor girado), se muestra girada igual: 'l' = mitad izquierda, 'r' = mitad derecha.
  const rot=o.rot||'', tp=(x,y)=>rot==='l'?[740-y,x]:rot==='r'?[y,1110-x]:[x,y], CWd=rot?740:1110, CHd=rot?1110:740;
  // Se muestra SIEMPRE el campo completo tal como lo ve el técnico en el editor (campo entero, o ½ campo girado): nada se recorta aunque no haya material ni jugadores.
  const vx=0, vy=0, w=CWd, h=rot?585:CHd;
  const kx=Math.min(bw/w,bh/h), ox=(bw-w*kx)/2, oy=(bh-h*kx)/2, NT=o.slots.y.length+o.slots.r.length+o.slots.g.length+o.slots.c.length+o.slots.k.length;
  dm=Math.round(Math.max(9,Math.min(dm,25.5*kx))); // mismo tamaño relativo que en el editor (cuerpo de la ficha = 25,5 u)
  const toks=[], sl=o.slots, as=o.asg, mkn={y:0,r:0,g:0,c:0,k:0}; if(!o.des) Object.keys(mkAll[idx]||{}).forEach((d)=>{ const q=mkAll[idx][d]; if(mkn[q]!=null) mkn[q]++; });
  // Un círculo va a color pleno cuando su plaza ya tiene jugador; si no, atenuado. Sin lista de equipos, se cuentan los jugadores marcados de cada color.
  const lab=(tm,k)=>{ const on=o.des?as[tm][k]!=null:k<mkn[tm]; const pz=sl[tm][k]; return {t:(!on&&o.des&&dm>=11&&o.posOn&&pz)?pz:'',on};};
  const px=(x,y)=>{ const q=tp(x,y); return [(q[0]-vx)*kx+ox-dm/2,(q[1]-vy)*kx+oy-dm/2]; };
  const push=(tm,x,y,k,role)=>{const q=px(x,y),lb=lab(tm,k),cc=CT(l,tm); const ring=tm==='k'?RING.k:(role==='defensor'?'#dc2626':'#16a34a');
    const tint=(h)=>{ const m=/^#?([0-9a-f]{6})$/i.exec(h||''); if(!m) return 'rgba(255,255,255,.55)'; const v=parseInt(m[1],16); return `rgba(${v>>16},${(v>>8)&255},${v&255},.4)`; };
    const fill=lb.on?cc.c:tint(cc.c), col=lb.on?cc.t:INK, bord=lb.on?'1px solid '+INK:'1.5px dashed '+INK;
    toks.push({lab:lb.t,st:`position:absolute;left:${q[0].toFixed(1)}px;top:${q[1].toFixed(1)}px;width:${dm}px;height:${dm}px;border-radius:50%;box-sizing:border-box;background:${fill};color:${col};border:${bord};box-shadow:0 0 0 1.6px #fff,0 0 0 3.2px ${lb.on?ring:'#9DB5A6'};display:flex;align-items:center;justify-content:center;font-size:${Math.max(6,dm*0.46).toFixed(1)}px;font-weight:800;line-height:1;font-family:${FONT}`});};
  ['k','y','r','g','c'].forEach((tm)=>{ (l.pos[tm]||[]).forEach((q,k)=>push(tm,q[0],q[1],k,q[2])); });
  const mid=l.goals[0]&&l.goals[1];
  return {raw:l.raw||null, zcols:l.zcols||null, vb:`${vx.toFixed(0)} ${vy.toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}`, tf:rot==='l'?'matrix(0 1 -1 0 740 0)':rot==='r'?'matrix(0 -1 1 0 0 1110)':'', ax:x0,ay:y0,aw,ah,
    g0x:x0-18,g1x:x0+aw,gy:y0+ah/2-38,g0o:l.goals[0]?1:0,g1o:l.goals[1]?1:0,mo:mid?1:0,mid:`M${x0+aw/2} ${y0}v${ah}`,toks,
    box:`position:relative;width:${bw}px;height:${bh}px;flex:none;border-radius:8px;overflow:hidden;background:#D2E6D6;border:1.5px solid ${AC};box-sizing:border-box`};
};
// ---------- tarjetas
const initial=(i)=>i;
const cards=[];
const rowsOut=[];
if(P.ok){ P.rows.forEach((r)=>{ const cells=[];
  r.ids.forEach((j)=>{ const o=TO[j], l=o.l, g=r.g, L=g.L, pad=g.pad, H=r.h, W=g.W;
    if(o.empty){ cells.push({empty:true,full:false,st:`border:2px dashed #AEB9B2;border-radius:10px;background:#FAFBF9;box-sizing:border-box;position:relative;height:${H}px;display:flex;align-items:center;justify-content:center;font-family:${FONT}`,pick:()=>env.openPick(j),
        k:'T'+(j+1), zf:'#14231B', fst:'', f:{vb:'0 0 10 10',ax:0,ay:0,aw:0,ah:0,mid:'M0 0',mo:0,g0x:0,gy:0,g1x:0,g0o:0,g1o:0,toks:[]},i1:j+1,badge:'',tst:'',ribSt:'',isP:false,tipo:'',esp:'',serie:'',t:'',tsz:'',chips:[],chst:'',desc:'',dsst:'',norm:'',nost:'',des:false,nodes:false,th:'',cols:[],colst:'',sum:[]}); return; }
    const tall=!g.wide; let bw,bh;
    // Ocupación racional: cada tarjeta usa solo el texto que realmente tiene y el resto se lo lleva el campo.
    let dlc=g.dl, nlc=g.nl, thc=g.th, nbc=g.nblk;
    if(!g.wide){ const iw=W-2*pad, rowsC=Math.max(1,o.slots.y.length,o.slots.r.length,o.slots.g.length,o.slots.c.length+o.slots.k.length);
      dlc=l.desc?Math.min(g.dl,est(l.desc,g.fs,iw)):0; nlc=l.norm?Math.min(g.nl,nest(l,g.fs,iw)):0; thc=Math.min(g.th,o.des?16+rowsC*g.V.row:20);
      nbc=g.nblk-(dlc===0?1:0)-((g.nl>0&&nlc===0)?1:0); }
    if(g.wide){ bw=g.fw; bh=Math.round(H-2*pad); }
    else { const fixed=17+g.tH+g.chH+dlc*g.lht+nlc*g.lht+thc+(nbc-1)*GP+2*pad; bw=Math.round(W-2*pad); bh=Math.round(H-fixed); }
    const dm=Math.round(Math.max(10,Math.min(L?26:22,bh/6.6)));
    const f=fieldOf(o,bw-3,bh-3,dm,j);
    // listas de jugadores por equipo
    const V=g.V, rh=V.row;
    const rowsOf=(tm)=>o.slots[tm].map((_,k)=>{const d=o.asg[tm][k],p=byD[d]; return {d:'',nm:d==null?'sin asignar':short(p.name),pos:o.posOn?(o.slots[tm][k]||''):'',hasPos:true,
        rst:`display:flex;align-items:center;gap:4px;height:${rh}px`,
        dst:`flex:none;width:${rh-1}px;height:${rh-1}px;border-radius:50%;box-sizing:border-box;background:${d==null?'#fff':CT(l,tm).c};border:${d==null?'1px dashed #A3ADA6':'1px solid '+INK};color:${d==null?'#8A938D':CT(l,tm).t};font-size:${(rh-5).toFixed(1)}px;font-weight:800;display:flex;align-items:center;justify-content:center;line-height:1`,
        nst:`flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:${(rh-3).toFixed(1)}px;font-weight:${d==null?400:600};color:${d==null?'#A3ADA6':INK};${d==null?'font-style:italic;':''}`,
        pst:`flex:none;width:20px;text-align:center;font-size:7px;font-weight:700;color:${MUT};background:#F0F2EE;border-radius:4px;line-height:${rh-3}px;${(o.posOn&&g.W>330)?'':'display:none'}`};});
    const comRows=rowsOf('c').map((x)=>({...x,pos:'COM',pst:x.pst.replace('display:none',g.W>330?'':'display:none')})).concat(rowsOf('k').map((x)=>({...x,pos:'POR',pst:x.pst.replace('display:none',g.W>330?'':'display:none')})));
    const colsRaw=[{nm:CT(l,'y').n,n:o.slots.y.length,dot:CT(l,'y').c,rows:rowsOf('y')},{nm:CT(l,'r').n,n:o.slots.r.length,dot:CT(l,'r').c,rows:rowsOf('r')},{nm:CT(l,'g').n,n:o.slots.g.length,dot:CT(l,'g').c,rows:rowsOf('g'),opt:true,has:o.slots.g.length>0},{nm:'Com. · Port.',n:o.slots.c.length+o.slots.k.length,dot:CT(l,'c').c,rows:comRows,opt:true,has:o.slots.c.length+o.slots.k.length>0}].filter((c)=>!c.opt||c.has);
    const cols=colsRaw.map((c,ci)=>({...c,cst:`display:flex;flex-direction:column;min-width:0;padding:0 ${ci<colsRaw.length-1?8:0}px 0 ${ci?8:0}px;${ci?'border-left:1px solid #DDE2DA;':''}`,
       hst:`display:flex;align-items:center;gap:4px;height:14px;margin-bottom:2px;border-bottom:1.5px solid ${INK};font-size:8.5px;font-weight:800;color:${INK};white-space:nowrap;overflow:hidden`,
       dotst:`width:8px;height:8px;border-radius:50%;background:${c.dot};border:1px solid ${INK};box-sizing:border-box;flex:none`}));
    const mkc={y:0,r:0,g:0,c:0,k:0}; Object.keys(mkAll[j]).forEach((d)=>{ mkc[mkAll[j][d]]++; }); const anyMk=TEAMS.some((tm)=>mkc[tm]>0);
    const sum=TEAMS.filter((tm)=>(anyMk?mkc[tm]:o.slots[tm].length)>0).map((tm)=>({l:(anyMk?mkc[tm]:o.slots[tm].length)+' '+CT(l,tm).n.toLowerCase(),dst:`width:9px;height:9px;border-radius:50%;background:${CT(l,tm).c};border:1px solid ${INK};box-sizing:border-box;flex:none`}));
    const DC={fuerza:['#E2E8F0','#334155','Fuerza'],resistencia:['#FFE4E6','#9F1239','Resistencia'],velocidad:['#DBEAFE','#1E40AF','Velocidad'],recuperatorio:['#D1FAE5','#065F46','Recuperación']}[l.dem];
    const cs0=l.cls||{objOf:[],objDef:[],contOf:[],contDef:[]}, fsz=L?9.5:9;
    const chStyle=(k)=>k==='o'?`font-size:${fsz}px;font-weight:700;color:${AC};background:${ACS};border-radius:99px;padding:1px 7px;white-space:nowrap`:`font-size:${fsz}px;font-weight:700;color:${MUT};border:1px solid ${BD};border-radius:99px;padding:0 6px;white-space:nowrap`;
    let bud=Math.floor((g.W-2*pad)/(fsz*0.62))-(DC?DC[2].length+4:0); const chips=DC?[{l:DC[2],st:`font-size:${fsz}px;font-weight:800;color:${DC[1]};background:${DC[0]};border-radius:99px;padding:1px 8px;white-space:nowrap`}]:[];
    cs0.objOf.concat(cs0.objDef).map((x)=>[x,'o']).concat(cs0.contOf.concat(cs0.contDef).map((x)=>[x,'c'])).forEach(([x,k])=>{ if(chips.length<5&&bud>=x.length+6){ chips.push({l:x,st:chStyle(k)}); bud-=x.length+6; } });
    cells.push({
      st:`border:${L?'2.4px solid '+AC:'1px solid '+BD};border-radius:10px;background:${L?ACL:'#fff'};box-sizing:border-box;overflow:hidden;position:relative;height:${H}px;padding:${pad}px;display:flex;flex-direction:${g.wide?'row':'column'};gap:${g.wide?10:GP}px;font-family:${FONT};color:${INK}`,
      empty:false, full:true, zf:({fuerza:'#64748B',resistencia:'#E11D48',velocidad:'#2563EB',recuperatorio:'#10B981'})[l.dem]||'#14231B', k:'T'+(j+1), pick:()=>set({sel:j,tab:'equipos'}),
      fst:f.box+(g.wide?'':';order:0'), f, i1:j+1,
      badge:`position:absolute;left:0;top:0;z-index:2;background:${L?AC:'#fff'};color:${L?'#fff':AC};font-weight:800;font-size:${L?13:12}px;border-right:1.5px solid ${AC};border-bottom:1.5px solid ${AC};border-radius:0 0 8px 0;padding:1px 9px`,
      tst:`flex:1;min-width:0;display:flex;flex-direction:column;gap:${GP}px;${g.wide?'justify-content:space-between':''}`,
      isP:L, ribSt:`background:${AC};color:#fff;font-size:8.5px;font-weight:800;letter-spacing:.1em;border-radius:99px;padding:1px 9px;white-space:nowrap`, tipo:l.tipo?l.tipo+' · ':'', esp:l.esp+' m · EII '+eiiOf(l), serie:CF(j).s+' × '+CF(j).m+'′ · '+CF(j).tot+'′'+(g.W>330&&CF(j).p>0?' · pausa '+fmtP(CF(j).p):''), t:l.t, tsz:`color:${L?AC:INK};font-size:${L?17:13.5}px;font-weight:800;line-height:1.1;height:${g.tH}px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:none`,
      chips, chst:g.chH?'display:flex;gap:3px;flex-wrap:nowrap;height:19px;overflow:hidden;align-content:flex-start;flex:none;align-items:center':'display:none',
      desc:l.desc, dsst:dlc===0?'display:none':`font-size:${g.fs}px;line-height:${g.lht/g.fs};height:${(dlc*g.lht).toFixed(1)}px;overflow:hidden;flex:none;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${dlc}`,
      norm:l.norm, nparts:l.parts||[], nost:nlc?`font-size:${g.fs}px;line-height:${g.lht/g.fs};height:${(nlc*g.lht).toFixed(1)}px;overflow:hidden;flex:none`:'display:none',
      des:o.des, nodes:!o.des, th:`height:${thc}px;flex:none;overflow:hidden`, cols, colst:`display:grid;grid-template-columns:repeat(${colsRaw.length},1fr);gap:0`, sum
    });
  });
  rowsOut.push({st:`display:grid;grid-template-columns:repeat(${r.c},1fr);gap:${GAP}px;height:${r.h}px;flex:none`,cells}); }); }
// ---------- hoja
const W=orient==='h'?1123:794, H=orient==='h'?794:1123, sw=orient==='h'?250:222;
const avail=players.filter((p)=>p.s==='d').length, part=players.filter((p)=>p.s==='p').length;
const stDot=(s,z)=>s==='d'?`flex:none;width:${z}px;height:${z}px;border-radius:50%;background:#16a34a`:s==='p'?`flex:none;width:${z}px;height:${z}px;border-radius:50%;background:linear-gradient(90deg,#F59E0B 50%,#fff 50%);border:1.5px solid #F59E0B;box-sizing:border-box`:s==='l'?`flex:none;width:${z}px;height:${z}px;background:#DC2626;border-radius:2px`:`flex:none;width:${z}px;height:${z}px;border-radius:50%;background:#fff;border:1.8px solid #8A93A8;box-sizing:border-box`;
const NEXT={d:'p',p:'f',f:'l',l:'d'};
const allAvail=()=>{ const ov={}; players.forEach((p)=>{ if(p.base!=='d') ov[p.d]='d'; }); set({status:ov}); };
const cleanAsg=(ov)=>asgAll.map((o)=>{const r={}; TEAMS.forEach((tm)=>{r[tm]=o[tm].map((d)=>{const p=byD[d]; const s=p?(ov[d]??p.base):null; return p&&(s==='d'||s==='p')?d:null;});}); return r;});
const setStatus=(d,s)=>{ const ov={...statusOv}; if(byD[d]&&s===byD[d].base) delete ov[d]; else ov[d]=s; set({status:ov}); };
// Densidad de la plantilla: con muchos jugadores las filas se compactan para que TODOS quepan en el panel sin solaparse.
const LH=orient==='h'?440:780, rowH=Math.max(8.5,Math.min(17,(LH-LINES.length*19)/Math.max(1,players.length))), fs=Math.min(orient==='h'?10.5:10,Math.max(6.5,rowH*0.74)), dz=Math.max(5,Math.min(9,Math.round(rowH-4)));
const sections=LINES.map((ln)=>{ const pl=players.filter((p)=>p.line===ln).sort((a,b)=>SORD[a.s]-SORD[b.s]||a.d-b.d);
  const rows=pl.map((p)=>{ const off=p.s==='l'||p.s==='f';
    const dots=[]; for(let i=0;i<n;i++){ let tm=null; if(des[i]){ TEAMS.forEach((t)=>{ if(asgAll[i][t].indexOf(p.d)>=0) tm=t; }); } else tm=mkAll[i][p.d]||null;
      const can=!des[i]&&!TO[i].empty&&okP(p), ORD=[null].concat(['y','r','g','c','k'].filter((t)=>TO[i].slots[t]&&TO[i].slots[t].length>0));
      dots.push({st:`flex:none;width:${dz}px;height:${dz}px;border-radius:50%;box-sizing:border-box;${tm?`background:${CT(TO[i].l,tm).c};border:1px solid ${INK}`:'background:#fff;border:1px solid #CBD3CD'};${can?'cursor:pointer':''}`,
        cyc:()=>{ if(!can) return; const nx=ORD[(ORD.indexOf(tm)+1)%ORD.length]; const na=mkRaw.map((o)=>({...o})); if(nx) na[i][p.d]=nx; else delete na[i][p.d]; set({mk:na}); }}); }
    return {dot:stDot(p.s,dz), cyc:()=>setStatus(p.d,NEXT[p.s]), nm:short(p.name), why:off&&p.why?p.why:'', hasWhy:off&&!!p.why, dots,
      rst:`display:flex;align-items:center;gap:5px;flex:1 1 0;min-height:0;overflow:hidden;${off?'opacity:.75':''}`, dst:`flex:none;width:16px;text-align:right;font-size:9.5px;font-weight:700;color:${off?'#8A938D':AC};font-variant-numeric:tabular-nums`,
      nst:`flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:${fs.toFixed(1)}px;font-weight:600;color:${off?'#8A938D':INK}`}; });
  const nav=pl.filter((p)=>p.s==='d'||p.s==='p').length;
  return {name:LN[ln].toUpperCase(), cnt:nav+'/'+pl.length, rows, st:`flex:${pl.length+1} 1 0;display:flex;flex-direction:column;min-height:0`}; });
const dotHead=Array.from({length:n},(_,i)=>({l:'T'+(i+1),st:`width:${dz}px;text-align:center;font-size:6.5px;font-weight:800;line-height:1;color:${des[i]?AC:'#8A938D'}`}));
const effT=sess.reduce((a,id,i)=>a+(id==null?0:CF(i).tot),0)||1, effP=princ.filter((i)=>i<n&&sess[i]!=null).reduce((a,i)=>a+CF(i).tot,0);
const segs=[{nm:'Calent.',mn:10,k:'w'}].concat(Array.from({length:n},(_,i)=>({nm:'T'+(i+1),mn:CF(i).tot,k:princ.indexOf(i)>=0?'p':'t',e:sess[i]==null}))).concat([{nm:'Calma',mn:5,k:'w'}]);
const tline=segs.map((s)=>{const fx=s.k==='w'?'flex:none;width:58px':`flex:${s.mn} 1 0;min-width:0`, P=s.k==='p';
  return {nm:(P?'★ ':'')+s.nm,mn:s.mn+'′',tm:s.k==='w'?'':(s.e?'—':Math.round(s.mn/effT*100)+' %'),
  bst:`${fx};background:${P?AC:s.k==='t'?ACS:'#fff'};color:${P?'#fff':INK};font-size:10px;font-weight:${P?800:700};padding:0 4px;height:22px;display:flex;align-items:center;justify-content:center;gap:4px;white-space:nowrap;border:${s.k==='w'?'1.3px dashed #9DB5A6':'1.3px solid '+AC};box-sizing:border-box;border-radius:6px;margin:0 1px;overflow:hidden;${s.e?'opacity:.5':''}`,
  mst:`font-weight:500;color:${P?'#D5E6DB':'#5B6B62'}`,
  tst:`${fx};font-size:9px;color:${P?AC:MUT};font-weight:${P?800:500};text-align:center;font-variant-numeric:tabular-nums;height:11px`};});
const card={tot:effT+'′',pr:effP+'′',pc:Math.round(effP/effT*100)+' %',hasP:effP>0,noP:effP===0,np:princ.filter((i)=>i<n).length};
const bajaL=players.filter((p)=>p.s==='l'||p.s==='f').map((p)=>short(p.name)+(p.why?' ('+(p.why.length>20?p.why.slice(0,19)+'…':p.why)+')':''));
const bajas=(bajaL.length>8?bajaL.slice(0,8).join(' · ')+' · +'+(bajaL.length-8)+' más':bajaL.join(' · '))||'ninguna';
const parcL=players.filter((p)=>p.s==='p').map((p)=>short(p.name));
const parc=(parcL.length>8?parcL.slice(0,8).join(', ')+' +'+(parcL.length-8)+' más':parcL.join(', '))||'ninguno';
const legend=(()=>{ const seen={}, out=[]; const add=(c,nm)=>{ if(seen[nm+c]) return; seen[nm+c]=1; out.push({l:nm,st:`width:8px;height:8px;border-radius:50%;background:${c};border:1px solid ${INK};box-sizing:border-box;flex:none`}); }; const used=TO.slice(0,n).filter((o)=>!o.empty); (used.length?used:[{l:null}]).forEach((o)=>['y','r','g'].forEach((tm)=>{ if(!o.slots||o.slots[tm].length>0||(tm!=='g'&&!used.length)){ const q=CT(o.l,tm); add(q.c,q.n); } })); if(used.some((o)=>o.slots.c.length)) add(TC.c,TN.c); if(used.some((o)=>o.slots.k.length)) add(TC.k,TN.k); return out; })();
const sc=Math.max(0.3,Math.min(1,(((env.area&&env.area.w)||1208)-32)/W,(((env.area&&env.area.h)||900)-32)/H)), shW=Math.round(W*sc), shH=Math.round(H*sc);
const doPdf=async()=>{
  if(st.pdfBusy) return;
  set({pdfBusy:true,pdfMsg:'Generando PDF…',pdfSig:sigNow});
  const S=2.5, w=W, h=H, ori=orient==='h'?'horizontal':'vertical', name='Sesion-'+(meta.num||'x')+'-'+ori+'.pdf';
  const toJpg=(c)=>new Promise((res,rej)=>{ try{ c.toBlob((b)=>b?res(b):rej(new Error('blob')),'image/jpeg',0.92); }catch(e){ rej(e); } });
  const fontCss=async()=>{ try{ if(window.__pzFont!==undefined) return window.__pzFont; const css=await (await fetch('https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap')).text(); const blocks=css.split('/*').filter((b)=>/^\s*latin\s*\*\//.test(b)); const cache={}; let out=''; for(const b of blocks){ const m=b.match(/url\((https:[^)]+)\)/); if(!m) continue; if(!cache[m[1]]){ const buf=await (await fetch(m[1])).arrayBuffer(); let bin=''; const u=new Uint8Array(buf); for(let k=0;k<u.length;k+=8192) bin+=String.fromCharCode.apply(null,u.subarray(k,k+8192)); cache[m[1]]='data:font/woff2;base64,'+btoa(bin); } out+=b.replace(/^[^@]*/,'').replace(m[1],cache[m[1]]); } window.__pzFont=out; return out; }catch(e){ window.__pzFont=''; return ''; } };
  const viaDraw=async(el)=>{
    try{ if(document.fonts&&document.fonts.ready) await document.fonts.ready; }catch(e){}
    const base=el.getBoundingClientRect(), f=S*w/base.width;
    const c=document.createElement('canvas'); c.width=Math.round(w*S); c.height=Math.round(h*S); const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height);
    const svgImgs=new Map(); const svgs=[...el.querySelectorAll('svg')];
    for(const sv of svgs){ const r=sv.getBoundingClientRect(); const cl=sv.cloneNode(true); cl.setAttribute('xmlns','http://www.w3.org/2000/svg'); cl.setAttribute('width',Math.max(1,Math.round(r.width*f))); cl.setAttribute('height',Math.max(1,Math.round(r.height*f))); cl.removeAttribute('style');
      const im=new Image(); await new Promise((ok)=>{ im.onload=ok; im.onerror=ok; im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(cl)); }); svgImgs.set(sv,im); }
    const px=(v)=>parseFloat(v)||0;
    const rr=(x,y,ww,hh,r)=>{ const [a,b,c2,d]=r; g.beginPath(); g.moveTo(x+a,y); g.lineTo(x+ww-b,y); g.arcTo(x+ww,y,x+ww,y+b,b||0.0001); g.lineTo(x+ww,y+hh-c2); g.arcTo(x+ww,y+hh,x+ww-c2,y+hh,c2||0.0001); g.lineTo(x+d,y+hh); g.arcTo(x,y+hh,x,y+hh-d,d||0.0001); g.lineTo(x,y+a); g.arcTo(x,y,x+a,y,a||0.0001); g.closePath(); };
    const radii=(cs,ww,hh)=>['TopLeft','TopRight','BottomRight','BottomLeft'].map((k)=>{ const v=cs['border'+k+'Radius']||'0'; const p=v.split(' ')[0]; let r=p.indexOf('%')>0?parseFloat(p)/100*Math.min(ww,hh):px(p)*S; return Math.min(r,ww/2,hh/2); });
    const clear=(col)=>!col||col==='transparent'||/rgba\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\)/.test(col);
    const drawText=(tn,cs)=>{ const txt=tn.nodeValue; if(!txt||!txt.trim()) return; const tt=cs.textTransform; const fs=px(cs.fontSize)*S; const ls=cs.letterSpacing==='normal'?0:px(cs.letterSpacing)*S;
      g.font=(cs.fontStyle==='italic'?'italic ':'')+(cs.fontWeight||'400')+' '+fs+'px '+cs.fontFamily; g.fillStyle=cs.color; g.textBaseline='middle'; g.textAlign='left';
      const rg=document.createRange(); const re=/\S+/g; let m;
      while((m=re.exec(txt))){ const word=m[0]; const draw=(a,b2,str)=>{ rg.setStart(tn,a); rg.setEnd(tn,b2); const rs=rg.getClientRects(); if(!rs.length) return; const r=rs[0]; const t2=tt==='uppercase'?str.toUpperCase():tt==='lowercase'?str.toLowerCase():str; g.fillText(t2,(r.left-base.left)*f,(r.top+r.height/2-base.top)*f+fs*0.04); };
        if(ls){ for(let q=0;q<word.length;q++) draw(m.index+q,m.index+q+1,word[q]); } else draw(m.index,m.index+word.length,word); } };
    const walk=(e,alpha)=>{ if(e.nodeType!==1) return; const cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden') return; const tag=e.tagName.toLowerCase(); if(tag==='script'||tag==='style') return;
      const a=alpha*(parseFloat(cs.opacity)||1); const r=e.getBoundingClientRect(); const x=(r.left-base.left)*f, y=(r.top-base.top)*f, ww=r.width*f, hh=r.height*f; g.save(); g.globalAlpha=a;
      if(tag==='svg'){ const im=svgImgs.get(e); if(im) g.drawImage(im,x,y,ww,hh); g.restore(); return; }
      const rad=radii(cs,ww,hh);
      const sh=cs.boxShadow; if(sh&&sh!=='none'){ sh.split(/,(?![^(]*\))/).map((q)=>q.trim()).reverse().forEach((one)=>{ const m=one.match(/^(rgba?\([^)]*\))\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px\s+(-?[\d.]+)px/); if(m&&px(m[4])===0&&!/inset/.test(one)){ const sp=px(m[5])*S; g.fillStyle=m[1]; rr(x-sp+px(m[2])*S,y-sp+px(m[3])*S,ww+2*sp,hh+2*sp,rad.map((q)=>q+sp)); g.fill(); } }); }
      if(!clear(cs.backgroundColor)&&ww>0&&hh>0){ g.fillStyle=cs.backgroundColor; rr(x,y,ww,hh,rad); g.fill(); }
      const bi=cs.backgroundImage; if(bi&&bi.indexOf('linear-gradient')===0){ const cols=bi.match(/rgba?\([^)]*\)/g)||[]; if(cols.length>=2){ g.save(); rr(x,y,ww,hh,rad); g.clip(); g.fillStyle=cols[0]; g.fillRect(x,y,ww/2,hh); g.fillStyle=cols[cols.length-1]; g.fillRect(x+ww/2,y,ww/2,hh); g.restore(); } }
      const bw=['Top','Right','Bottom','Left'].map((k)=>cs['border'+k+'Style']==='none'?0:px(cs['border'+k+'Width'])*S);
      if(bw.some((q)=>q>0)){ const uni=bw.every((q)=>q===bw[0])&&['Right','Bottom','Left'].every((k)=>cs['border'+k+'Color']===cs.borderTopColor&&cs['border'+k+'Style']===cs.borderTopStyle);
        if(uni){ const b0=bw[0]; g.strokeStyle=cs.borderTopColor; g.lineWidth=b0; g.setLineDash(cs.borderTopStyle==='dashed'?[b0*3,b0*2]:cs.borderTopStyle==='dotted'?[b0,b0]:[]); rr(x+b0/2,y+b0/2,ww-b0,hh-b0,rad.map((q)=>Math.max(0,q-b0/2))); g.stroke(); g.setLineDash([]); }
        else { const sd=[['Top',x,y,ww,bw[0]],['Bottom',x,y+hh-bw[2],ww,bw[2]]]; sd.forEach(([k,sx,sy,sw,sh2])=>{ if(sh2>0){ g.fillStyle=cs['border'+k+'Color']; g.fillRect(sx,sy,sw,sh2); } }); [['Left',x,bw[3]],['Right',x+ww-bw[1],bw[1]]].forEach(([k,sx,sw])=>{ if(sw>0){ g.fillStyle=cs['border'+k+'Color']; g.fillRect(sx,y,sw,hh); } }); } }
      const clip=(cs.overflowX!=='visible'||cs.overflowY!=='visible'); if(clip){ rr(x,y,ww,hh,rad); g.clip(); }
      e.childNodes.forEach((nd)=>{ if(nd.nodeType===3) drawText(nd,cs); else walk(nd,a); });
      g.restore(); };
    walk(el,1); return toJpg(c); };
  const viaH2c=async(el)=>{ if(!window.html2canvas){ await new Promise((ok,ko)=>{ const sc=document.createElement('script'); sc.src='https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'; sc.onload=ok; sc.onerror=()=>ko(new Error('h2c')); document.head.appendChild(sc); setTimeout(()=>ko(new Error('timeout')),9000); }); }
    const c=await window.html2canvas(el,{scale:S,backgroundColor:'#ffffff',useCORS:true,onclone:(d)=>{ const n=d.querySelector('.pr-inner'); if(n) n.style.transform='none'; const q=d.querySelector('.pr-wrap'); if(q){ q.style.width=w+'px'; q.style.height=h+'px'; q.style.overflow='visible'; } }}); return toJpg(c); };
  const pdfOf=async(jpg)=>{ const bytes=new Uint8Array(await jpg.arrayBuffer()); const bmp=await createImageBitmap(jpg); const iw=bmp.width, ih=bmp.height; const pw=orient==='h'?841.89:595.28, ph=orient==='h'?595.28:841.89; const enc=new TextEncoder(); const parts=[], offs=[]; let len=0; const push=(u)=>{ parts.push(u); len+=u.length; }; const T=(t)=>push(enc.encode(t));
    T('%PDF-1.4\n'); const obj=(n,body,stream)=>{ offs[n]=len; T(n+' 0 obj\n'+body); if(stream){ T('\nstream\n'); push(stream); T('\nendstream'); } T('\nendobj\n'); };
    const content=enc.encode('q '+pw+' 0 0 '+ph+' 0 0 cm /Im0 Do Q');
    obj(1,'<< /Type /Catalog /Pages 2 0 R >>'); obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+pw+' '+ph+'] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
    obj(4,'<< /Type /XObject /Subtype /Image /Width '+iw+' /Height '+ih+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>',bytes);
    obj(5,'<< /Length '+content.length+' >>',content);
    const xr=len; T('xref\n0 6\n0000000000 65535 f \n'); for(let k=1;k<=5;k++) T(String(offs[k]).padStart(10,'0')+' 00000 n \n'); T('trailer\n<< /Size 6 /Root 1 0 R /Info << /Title (Sesion '+String((meta&&meta.num)||'')+') >> >>\nstartxref\n'+xr+'\n%%EOF');
    const out=new Uint8Array(len); let p=0; parts.forEach((u)=>{ out.set(u,p); p+=u.length; }); return new Blob([out],{type:'application/pdf'}); };
  try{
    const el=document.querySelector('.pr-inner'); if(!el) throw new Error('hoja no encontrada');
    let jpg=null; try{ jpg=await viaDraw(el); }catch(e1){ jpg=null; }
    if(!jpg){ jpg=await viaH2c(el); }
    const pdf=await pdfOf(jpg); const url=URL.createObjectURL(pdf);
    window.__pzPdf={blob:pdf,name,url};
    // En iPad/iPhone la descarga automática no funciona tras generar: se ofrece el botón "Guardar o compartir" (hoja de compartir → Guardar en Archivos).
    const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    if(!ios){ try{ const a=document.createElement('a'); a.href=url; a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>a.remove(),500); }catch(e2){} }
    set({pdfBusy:false,pdfUrl:url,pdfName:name,pdfMsg:ios?'PDF listo ('+Math.round(pdf.size/1024)+' KB). Pulsa «Guardar o compartir PDF».':'PDF generado ('+Math.round(pdf.size/1024)+' KB). Si no se ha descargado, usa el botón de abajo.'});
  }catch(e){
    set({pdfBusy:false,pdfMsg:'No se pudo generar el PDF aquí ('+(e&&e.message||e)+'). Abriendo impresión…'});
    try{ const old=document.getElementById('pdfPage'); if(old) old.remove(); const el2=document.createElement('style'); el2.id='pdfPage'; el2.textContent='@page{size:A4 '+(orient==='h'?'landscape':'portrait')+';margin:0}'; document.head.appendChild(el2); window.print(); }catch(e3){}
  } };
const sheetDims={wrap:`width:${shW}px;height:${shH}px;overflow:hidden;flex:none;box-shadow:0 2px 18px rgba(20,35,27,.18);background:#fff`,
  inner:`width:${W}px;height:${H}px;transform:scale(${sc});transform-origin:0 0;display:flex;background:#fff;font-family:${FONT};color:${INK};overflow:hidden`,
  side:`width:${sw}px;flex:none;background:${mixW(AC,.91)};border-right:1px solid ${ACM};display:flex;flex-direction:column;gap:8px;overflow:hidden;box-sizing:border-box;padding:16px`,
  main:`width:${W-sw}px;padding:16px;box-sizing:border-box;display:flex;flex-direction:column;gap:${GAP}px`,
  body:`display:flex;flex-direction:column;gap:${GAP}px;height:${AV[orient]}px;flex:none`};
// ---------- panel de control
const tabs=[['plantilla','1 · Plantilla'],['tareas','2 · Tareas'],['equipos','3 · Equipos'],['hoja','4 · Hoja']].map(([k,l])=>({l,pick:()=>set({tab:k}),st:`flex:1;height:34px;border:none;border-bottom:3px solid ${tab===k?D2:'transparent'};background:${tab===k?'#fff':'transparent'};color:${tab===k?D2:MUT};font-weight:800;font-size:11.5px;font-family:${FONT};cursor:pointer`}));
const seg=(on)=>`flex:1;height:34px;border-radius:9px;border:1.5px solid ${on?D2:BD};background:${on?D2:'#fff'};color:${on?'#fff':INK};font-weight:800;font-size:13px;font-family:${FONT};cursor:pointer`;
const segBad=`flex:1;height:34px;border-radius:9px;border:1.5px dashed ${BD};background:#fff;color:#A3ADA6;font-weight:800;font-size:13px;font-family:${FONT};cursor:pointer`;
const defDes=(k)=>des.slice();
const orBtns=[['h','Horizontal'],['v','Vertical']].map(([k,l])=>({l,st:seg(orient===k),pick:()=>tryCfg({n,princ,des,orient:k})}));
const tailOf=(nn,k)=>Array.from({length:k},(_,i)=>nn-k+i);
const isTail=princ.length>0&&princ.slice().sort((a,b)=>a-b).join()===tailOf(n,princ.length).join();
const pBtns=[0,1,2,3].map((v)=>{ if(v>n) return {l:String(v),st:segBad,pick:()=>set({msg:'No puede haber más principales que tareas.',msgOk:false})};
  const sp=princ.slice().sort((a,b)=>a-b); let np;
  if(v<=sp.length) np=sp.slice(sp.length-v); else { np=sp.slice(); for(let i=n-1;i>=0&&np.length<v;i--) if(np.indexOf(i)<0) np.push(i); np.sort((a,b)=>a-b); }
  return {l:String(v),st:seg(v===princ.length),pick:()=>tryCfg({n,princ:np,des,orient})}; });
const taskRows=Array.from({length:n},(_,i)=>{ const isP=princ.indexOf(i)>=0;
  return {k:'T'+(i+1), name:LIB(tasks[i]).t, tipo:LIB(tasks[i]).tipo,
    pst:`flex:none;height:28px;padding:0 9px;border-radius:8px;border:1.5px solid ${isP?D2:BD};background:${isP?D2:'#fff'};color:${isP?'#fff':MUT};font-weight:800;font-size:11px;font-family:${FONT};cursor:pointer`,
    onP:()=>{ const np=isP?princ.filter((x)=>x!==i):princ.concat([i]).sort((a,b)=>a-b); tryCfg({n,princ:np,des,orient}); },
    dst:`flex:none;height:28px;padding:0 9px;border-radius:8px;border:1.5px solid ${des[i]?D2:BD};background:${des[i]?SOFT:'#fff'};color:${des[i]?D2:MUT};font-weight:800;font-size:11px;font-family:${FONT};cursor:pointer`,
    onD:()=>{ const nd=des.slice(); nd[i]=!nd[i];
      // Al activar/desactivar la lista de equipos se traspasa lo ya marcado, para no perder el trabajo hecho.
      const na=asgRaw.map((o)=>({y:o.y.slice(),r:o.r.slice(),g:(o.g||[]).slice(),c:o.c.slice(),k:o.k.slice()})), m=mkRaw.map((o)=>({...o}));
      if(des[i]){ const o={}; TEAMS.forEach((tm)=>na[i][tm].forEach((d)=>{ if(d!=null) o[d]=tm; })); m[i]=o; }
      else { const by={}; Object.keys(mkRaw[i]).forEach((d)=>{ (by[mkRaw[i][d]]=by[mkRaw[i][d]]||[]).push(Number(d)); }); TEAMS.forEach((tm)=>{ const ls=by[tm]||[]; na[i][tm]=na[i][tm].map((_,k)=>ls[k]!=null?ls[k]:null); }); }
      tryCfg({n,princ,des:nd,orient},{asg:na,mk:m}); },
    ptxt:isP?'★ Principal':'Principal', dtxt:des[i]?'✓ Equipos':'Equipos'}; });
const defMk=(id)=>{ const o={}; if(id==null) return o; const a=D.lib[id].assign; TEAMS.forEach((tm)=>(a[tm]||[]).forEach((d)=>{ if(d!=null) o[d]=tm; })); return o; };
const reidx=(order,newSess,extra)=>{ const asgN=[],mkN=[],desN=[],cfgN=[]; for(let k=0;k<6;k++){ const o=k<order.length?order[k]:-2;
    if(o>=0){ asgN.push(asgRaw[o]); mkN.push(mkRaw[o]); desN.push(des[o]); const cc=CF(o); cfgN.push(cfgSt[o]?{s:cc.s,m:cc.m,p:cc.p}:null); } else { asgN.push(null); cfgN.push(null); mkN.push(o===-1?defMk(newSess[k]):{}); desN.push(!!(extra&&extra.keepDes===k&&des[k])); } }
  const pr=(extra&&extra.keepPrinc)?princ.slice():princ.map((o)=>order.indexOf(o)).filter((x)=>x>=0).sort((a,b)=>a-b);
  tryCfg({n:newSess.length,princ:(extra&&extra.tail)?tailOf(newSess.length,Math.min(princ.length,newSess.length)):pr,des:desN,orient},{sess:newSess,asg:asgN,mk:mkN,cfg:cfgN,sel:0,pickSlot:null}); };
const range=(k)=>Array.from({length:k},(_,i)=>i);

const setCount=(v)=>{ if(v===n) return; if(v>n){ const un=Array(v-n).fill(null); reidx(range(n).concat(un.map(()=>-1)),sess.concat(un),{tail:isTail}); } else reidx(range(v),sess.slice(0,v),{tail:isTail}); };
const moveTask=(i,d)=>{ const j=i+d; if(j<0||j>=n) return; const o=range(n); o[i]=j; o[j]=i; const ns=sess.slice(); ns[i]=sess[j]; ns[j]=sess[i]; reidx(o,ns); };
const chooseTask=(i,id)=>{ id=Number(id)===id?id:id; if(sess[i]===id){ set({pickSlot:null}); return; } const j=sess.indexOf(id), o=range(n), ns=sess.slice();
  if(j>=0){ o[i]=j; o[j]=i; ns[i]=sess[j]; ns[j]=sess[i]; reidx(o,ns); } else { o[i]=-1; ns[i]=id; reidx(o,ns,{keepDes:i,keepPrinc:true}); } };
const pickSlot=null;
if(env.expose) env.expose({ choose:(i,id)=>chooseTask(i,id), count:n });
const nBtnsT=[1,2,3,4,5,6].map((v)=>({l:String(v),st:seg(v===n),pick:()=>setCount(v)}));
const stepB=`width:26px;height:28px;flex:none;border-radius:7px;border:1.5px solid ${BD};background:#fff;color:${INK};font-size:16px;font-weight:800;cursor:pointer;font-family:${FONT};padding:0;line-height:1`;
const sessRows=sess.map((id,i)=>({has:id!=null,k:'T'+(i+1),ctl:id==null?[]:(()=>{ const c=CF(i); return [
  {lab:'Series',val:String(c.s),dec:()=>setCf(i,'s',Math.max(1,c.s-1)),inc:()=>setCf(i,'s',Math.min(12,c.s+1))},
  {lab:'Min / serie',val:c.m+'′',dec:()=>setCf(i,'m',Math.max(1,c.m-1)),inc:()=>setCf(i,'m',Math.min(40,c.m+1))},
  {lab:'Pausa',val:c.p<=0?'—':fmtP(c.p),dec:()=>setCf(i,'p',Math.max(0,c.p-15)),inc:()=>setCf(i,'p',Math.min(300,c.p+15))}]; })(),
  tot:id==null?'':(CF(i).tot+'′ de tiempo efectivo'),stepB,name:id==null?'Sin elegir':LIB(id).t,meta:id==null?'Abre la biblioteca y elige la tarea':(LIB(id).tipo?LIB(id).tipo+' · ':'')+LIB(id).esp+' m',btxt:id==null?'Abrir biblioteca · elegir tarea':'Abrir biblioteca · cambiar tarea',
  st:`border:1px solid ${BD};border-radius:10px;padding:8px;background:#fff;display:flex;flex-direction:column;gap:7px`,
  kst:`flex:none;width:26px;font-weight:800;font-size:13px;color:${D2}`, nst:'flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.25',
  rotTxt:id==null?'':'Campo: '+(rotS[id]!=null?({h:'horizontal',l:'vertical · izquierda',r:'vertical · derecha'}[rotS[id]]):'automático ('+(rotOf(id)?'vertical':'horizontal')+')'),
  rot:()=>{ if(id==null) return; const nx={undefined:'h',h:'l',l:'r',r:undefined}[rotS[id]]; const m={...rotS}; if(nx===undefined) delete m[id]; else m[id]=nx; set({rotS:m}); },
  xf:id==null?[]:XK.map(([k,lb])=>({l:lb,val:exOf(id)[k],on:(e)=>set({xS:{...xS,[id]:{...(xS[id]||{}),[k]:e.target.value}}})})), xopen:id!=null&&XK.some(([k])=>String(exOf(id)[k]||'').trim()!==''),
  rst:`flex:1;height:30px;border-radius:8px;border:1.5px solid ${BD};background:#fff;color:${INK};font-weight:700;font-size:11px;font-family:${FONT};cursor:pointer`,
  open:()=>env.openPick(i),up:()=>moveTask(i,-1),dn:()=>moveTask(i,1),
  ust:`width:30px;height:30px;border-radius:7px;border:1.5px solid ${BD};background:#fff;color:${i===0?'#C5CCC7':INK};font-size:12px;font-weight:800;cursor:pointer;font-family:${FONT}`,
  dst:`width:30px;height:30px;border-radius:7px;border:1.5px solid ${BD};background:#fff;color:${i===n-1?'#C5CCC7':INK};font-size:12px;font-weight:800;cursor:pointer;font-family:${FONT}`,
  bst:`flex:1;height:32px;border-radius:8px;border:none;background:${D2};color:#fff;font-weight:800;font-size:12px;font-family:${FONT};cursor:pointer`}));

// ---------- biblioteca de sesiones
const MESES=['Agosto','Septiembre','Octubre','Noviembre','Diciembre','Enero','Febrero','Marzo','Abril','Mayo','Junio'];
const meta=st.meta??{mes:'',micro:'',num:'',id:null,estado:'borrador'};
const metaOk=!!(meta.mes&&meta.micro&&meta.num);
const sesAll=env.sessions||[];
const dupOf=(num,id)=>sesAll.find((x)=>x.num===Number(num)&&x.id!==id);
const snapNow=()=>({orient,sess:sess.slice(),des:des.slice(),princ:princ.slice(),asg:JSON.parse(JSON.stringify(asgRaw)),mk:JSON.parse(JSON.stringify(mkRaw)),cfg:[0,1,2,3,4,5].map((i)=>{const c=CF(i);return {s:c.s,m:c.m,p:c.p};}),status:{...statusOv},libS:JSON.parse(JSON.stringify(libS)),rotS:{...rotS},xS:JSON.parse(JSON.stringify(xS))});
const sigNow=JSON.stringify([snapNow(),meta,orient]);
const pdfStale=!!st.pdfUrl&&!st.pdfBusy&&st.pdfSig!==sigNow;
const discardOk=()=>!(!meta.id&&sess.some((id)=>id!=null))||typeof window==='undefined'||window.confirm('Tienes una sesión sin guardar y se perdería. ¿Continuar?');
const loadSes=(rec,extra)=>{ const q=rec.snap; set({orient:q.orient,sess:q.sess.slice(),des:q.des.slice(),princ:q.princ.slice(),asg:q.asg?JSON.parse(JSON.stringify(q.asg)):undefined,mk:q.mk?JSON.parse(JSON.stringify(q.mk)):undefined,cfg:q.cfg?q.cfg.map((c)=>({...c})):undefined,status:q.status?{...q.status}:{},libS:q.libS?JSON.parse(JSON.stringify(q.libS)):{},rotS:q.rotS?{...q.rotS}:{},xS:q.xS?JSON.parse(JSON.stringify(q.xS)):{},sel:0,pickSlot:null,libOpen:false,dlg:null,msg:'',smsg:'',tab:'tareas',meta:{mes:rec.mes,micro:rec.micro,num:rec.num,id:rec.id,estado:rec.estado},...(extra||{})}); };
const saveSes=(estado)=>{ if(!metaOk){ set({smsg:'Para guardar hacen falta Mes, Microciclo y Nº de sesión.',smOk:false}); return; } const d=dupOf(meta.num,meta.id); if(d){ set({smsg:`Ya existe la sesión ${d.num} (Microciclo ${d.micro}, ${d.mes}).`,smOk:false}); return; }
  const id=meta.id||('s'+Date.now()), rec={id,mes:meta.mes,micro:Number(meta.micro),num:Number(meta.num),estado,snap:snapNow()};
  env.setSessions(meta.id?sesAll.map((x)=>x.id===id?rec:x):sesAll.concat([rec])); set({meta:{...meta,id,estado,micro:Number(meta.micro),num:Number(meta.num)},smsg:estado==='hecha'?'Sesión terminada y guardada.':'Borrador guardado. Puedes seguirla cuando quieras.',smOk:true}); };
const finishSes=()=>{ if(sess.some((x)=>x==null)){ set({smsg:'Faltan tareas por elegir. Termina la sesión cuando todos los huecos tengan tarea.',smOk:false}); return; } saveSes('hecha'); };
const numO=(k,cur,ph)=>[{v:'',l:ph,sel:cur===''||cur==null}].concat(Array.from({length:k},(_,i)=>({v:String(i+1),l:String(i+1),sel:String(i+1)===String(cur)})));
const mesO=(cur,ph)=>[{v:'',l:ph,sel:!cur}].concat(MESES.map((m)=>({v:m,l:m,sel:m===cur})));
const sesStrip={mesO:mesO(meta.mes,'Mes…'),microO:numO(45,meta.micro,'Micro…'),numO:numO(150,meta.num,'Nº…'),
  onMes:(e)=>set({meta:{...meta,mes:e.target.value},smsg:''}),onMicro:(e)=>set({meta:{...meta,micro:e.target.value?Number(e.target.value):''},smsg:''}),onNum:(e)=>set({meta:{...meta,num:e.target.value?Number(e.target.value):''},smsg:''}),
  mesBad:!meta.mes,microBad:!meta.micro,numBad:!meta.num,
  saveTxt:meta.estado==='hecha'?'Guardar cambios':'Guardar borrador',save:()=>saveSes(meta.estado==='hecha'?'hecha':'borrador'),finish:finishSes,showFinish:meta.estado!=='hecha',
  openLib:()=>set({libOpen:true,libTab:'sesiones',pickSlot:null}),
  state:meta.id?(meta.estado==='hecha'?'● Terminada':'● Borrador guardado'):'○ Sin guardar',stateSt:`font-size:11px;font-weight:800;color:${meta.id?(meta.estado==='hecha'?D2:'#92400E'):'#8A938D'}`,
  msgs:st.smsg?[{t:st.smsg,st:`font-size:11px;line-height:1.35;font-weight:600;color:${st.smOk?D2:'#B42318'}`}]:[]};
const metaSheet={num:meta.num||'—',micro:meta.micro||'—',mesTxt:(meta.mes||'—')+' 2026'};
const libOpen=!!st.libOpen, libTab='sesiones';
const pickMode=false;
const showLib=libOpen, libTasks=false, libSes=libOpen;
const segT=(on)=>`height:42px;padding:0 22px;border-radius:10px;border:1.5px solid ${on?D2:'#E2E4DE'};background:${on?D2:'#fff'};color:${on?'#fff':INK};font-weight:800;font-size:14px;cursor:pointer;font-family:${FONT}`;
const libTabs=[{l:'Tareas · '+D.n,st:segT(false),pick:()=>env.goTasks()},{l:'Sesiones · '+sesAll.length,st:segT(true),pick:()=>{}}];
const SF=st.sf??{mes:'',micro:'',num:'',estado:''};
const uniq=(a)=>a.filter((x,i)=>a.indexOf(x)===i);
const sOpt=(vals,cur,all)=>[{v:'',l:all,sel:cur===''}].concat(vals.map((x)=>({v:String(x),l:String(x),sel:String(x)===String(cur)})));
const sFil=sesAll.filter((x)=>(!SF.mes||x.mes===SF.mes)&&(!SF.micro||String(x.micro)===SF.micro)&&(!SF.num||String(x.num)===SF.num)&&(!SF.estado||x.estado===SF.estado)).sort((a,b)=>b.num-a.num);
const okId=(id)=>id!=null&&!!D.lib[id];
const statOf=(rec)=>{ const q=rec.snap; let tot=0,empty=0; q.sess.forEach((id,i)=>{ if(!okId(id)){ empty++; return; } const b=parseS(D.lib[id]),o=(q.cfg&&q.cfg[i])||{}; tot+=(o.s??b.s)*(o.m??b.m); }); return {tot,empty,cnt:q.sess.length}; };
const ESTC={borrador:'background:#FEF3C7;color:#92400E',hecha:'background:#D1FAE5;color:#065F46'};
const sesRowsL=sFil.map((rec)=>{ const q=rec.snap, S2=statOf(rec), hz=q.orient==='h', nn=q.sess.length, cols=nn<=3?nn:(nn===4?2:3), tl=Math.max(S2.tot,1);
  const bar=q.sess.map((id,i)=>{ const b=!okId(id)?null:parseS(D.lib[id]), o=(q.cfg&&q.cfg[i])||{}, m=b?(o.s??b.s)*(o.m??b.m):6, P=q.princ.indexOf(i)>=0; return {st:`flex:${m};height:6px;border-radius:2px;background:${!okId(id)?'#E2E4DE':P?D2:'#9DB5A6'}`}; });
  const cells=q.sess.map((id,i)=>{ const P=q.princ.indexOf(i)>=0; return {st:!okId(id)?'border:1.2px dashed #AEB9B2;background:#fff;border-radius:3px':`border:${P?'2px solid '+D2:'1px solid #9DB5A6'};background:${P?'#CFE8D8':'#E2EEE6'};border-radius:3px`}; });
  const names=q.sess.filter(okId).slice(0,3).map((id)=>({t:D.lib[id].t}));
  return {num:rec.num,sub:'Microciclo '+rec.micro+' · '+rec.mes,badge:rec.estado==='hecha'?'Hecha':'Borrador',bst:`padding:2px 9px;border-radius:999px;font-size:10.5px;font-weight:800;${ESTC[rec.estado]}`,
    stats:S2.cnt+' tareas · '+S2.tot+'′ efectivos'+(S2.empty?' · '+S2.empty+' por elegir':''),names,ori:hz?'A4 horizontal':'A4 vertical',
    st:`border:1.5px solid ${rec.estado==='borrador'?'#E7C873':'#E2E4DE'};background:#fff;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:9px`,
    sheetSt:`width:${hz?190:104}px;height:${hz?134:147}px;background:#fff;border:1px solid #AEB9B2;border-radius:4px;box-sizing:border-box;padding:6px;display:flex;flex-direction:column;gap:4px;box-shadow:0 1px 3px rgba(0,0,0,.12)`,
    gridSt:`flex:1;display:grid;grid-template-columns:repeat(${cols},1fr);gap:4px`,bar,cells,
    mainTxt:rec.estado==='hecha'?'Abrir':'Continuar',main:()=>{ if(discardOk()) loadSes(rec); },
    del:()=>{ if(typeof window==='undefined'||window.confirm('¿Eliminar la sesión '+rec.num+'? No se puede deshacer.')) env.setSessions(sesAll.filter((x)=>x.id!==rec.id)); },
    reuse:()=>set({dlg:{mode:'reuse',from:rec.id,mes:rec.mes,micro:String(rec.micro),num:String((sesAll.length?Math.max(...sesAll.map((x)=>x.num)):0)+1),err:''}}),
    mst:`flex:1;height:38px;border-radius:10px;border:none;background:${D2};color:#fff;font-weight:800;font-size:13px;font-family:${FONT};cursor:pointer`,
    rst:`flex:1;height:38px;border-radius:10px;border:1.5px solid ${D2};background:#fff;color:${D2};font-weight:800;font-size:13px;font-family:${FONT};cursor:pointer`}; });
const sesFilt={sMesO:sOpt(MESES.filter((m)=>sesAll.some((x)=>x.mes===m)),SF.mes,'Todos los meses'),sMicroO:sOpt(uniq(sesAll.map((x)=>x.micro)).sort((a,b)=>a-b),SF.micro,'Todos'),sNumO:sOpt(uniq(sesAll.map((x)=>x.num)).sort((a,b)=>a-b),SF.num,'Todos'),
  onSMes:(e)=>set({sf:{...SF,mes:e.target.value}}),onSMicro:(e)=>set({sf:{...SF,micro:e.target.value}}),onSNum:(e)=>set({sf:{...SF,num:e.target.value}}),
  estBtns:[['','Todas'],['borrador','Borradores'],['hecha','Hechas']].map(([v,l])=>({l,st:`height:40px;padding:0 14px;border-radius:10px;border:1.5px solid ${SF.estado===v?D2:'#E2E4DE'};background:${SF.estado===v?D2:'#fff'};color:${SF.estado===v?'#fff':INK};font-weight:700;font-size:13px;cursor:pointer;font-family:${FONT}`,pick:()=>set({sf:{...SF,estado:v}})})),
  sCount:sFil.length+' de '+sesAll.length+' sesiones',sNone:sFil.length===0,sClear:()=>set({sf:{mes:'',micro:'',num:'',estado:''}}),
  newSes:()=>set({dlg:{mode:'new',from:null,mes:'',micro:'',num:'',err:''}})};
const dlg=st.dlg||null;
const dlgV=dlg?{open:true,title:dlg.mode==='reuse'?'Reutilizar sesión '+(sesAll.find((x)=>x.id===dlg.from)||{}).num:'Nueva sesión',sub:dlg.mode==='reuse'?'Se crea un borrador con las mismas tareas. Indica en qué mes, microciclo y número se registra.':'Estos tres datos son obligatorios para registrar la sesión. Después puedes dejarla en borrador.',
  mesO:mesO(dlg.mes,'Elige mes…'),microO:numO(45,dlg.micro,'Elige microciclo…'),numO:numO(150,dlg.num,'Elige nº…'),onMes:(e)=>set({dlg:{...dlg,mes:e.target.value,err:''}}),onMicro:(e)=>set({dlg:{...dlg,micro:e.target.value,err:''}}),onNum:(e)=>set({dlg:{...dlg,num:e.target.value,err:''}}),
  err:dlg.err?[{t:dlg.err}]:[],cancel:()=>set({dlg:null}),go:()=>{ if(!discardOk()) return; if(!dlg.mes||!dlg.micro||!dlg.num){ set({dlg:{...dlg,err:'Mes, Microciclo y Nº de sesión son obligatorios.'}}); return; } const d=dupOf(dlg.num,null); if(d){ set({dlg:{...dlg,err:`Ya existe la sesión ${d.num} (Microciclo ${d.micro}, ${d.mes}).`}}); return; }
    const src=dlg.from?sesAll.find((x)=>x.id===dlg.from):null, snap=src?JSON.parse(JSON.stringify(src.snap)):{orient:'h',sess:[null,null,null,null],des:[false,false,false,false,false,false],princ:[3]};
    const rec={id:'s'+Date.now(),mes:dlg.mes,micro:Number(dlg.micro),num:Number(dlg.num),estado:'borrador',snap}; env.setSessions(sesAll.concat([rec])); loadSes(rec,{smsg:dlg.mode==='reuse'?'Copia creada como borrador. Ajusta lo que quieras.':'Sesión creada en borrador. Elige las tareas en la pestaña 2.',smOk:true}); }}:{open:false,err:[]};
const pickTitle=pickSlot!=null?`Elige la tarea para T${pickSlot+1}`:'';
const nTxt=n+' de 6';
const okBox=P.ok?`1 hoja A4 · ${P.rows.length} filas · letra ${P.lv===0?'normal':P.lv===1?'normal (sin etiquetas)':P.lv===2?'compacta':'muy compacta'}`:'Configuración no válida';
const msgs=msg?[{t:msg,st:`font-size:11.5px;line-height:1.35;font-weight:600;color:${st.msgOk?D2:'#B42318'}`}]:[];
// ---------- equipos
const cur=TO[sel], curSlots=cur.slots;
const taskList=Array.from({length:n},(_,i)=>{ const o=TO[i], tot=TEAMS.reduce((a,tm)=>a+o.slots[tm].length,0), fl=TEAMS.reduce((a,tm)=>a+o.asg[tm].filter((d)=>d!=null).length,0), on=i===sel;
  return {k:'T'+(i+1), name:LIB(tasks[i]).t, cnt:fl+'/'+tot, pick:()=>set({sel:i}),
    st:`width:100%;display:flex;align-items:center;gap:8px;height:34px;padding:0 10px;border-radius:9px;border:1.5px solid ${on?D2:BD};background:${on?SOFT:'#fff'};color:${INK};font-family:${FONT};cursor:pointer;box-sizing:border-box;text-align:left`,
    kst:`flex:none;font-weight:800;font-size:12px;color:${D2};width:24px`, nst:`flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px;font-weight:${on?800:600}`,
    cst:`flex:none;font-size:11px;font-weight:800;color:${fl===tot?D2:MUT};border:1px solid ${fl===tot?D2:BD};border-radius:99px;padding:1px 8px;background:#fff`}; });
const taskChips=Array.from({length:n},(_,i)=>({l:'T'+(i+1),st:`flex:1;height:30px;border-radius:8px;border:1.5px solid ${i===sel?D2:BD};background:${i===sel?D2:'#fff'};color:${i===sel?'#fff':INK};font-weight:800;font-size:12px;font-family:${FONT};cursor:pointer`,pick:()=>set({sel:i})}));
const commit=(na)=>{ const m=mkRaw.map((o)=>({...o})); if(!des[sel]){ const o={}; TEAMS.forEach((tm)=>na[sel][tm].forEach((d)=>{ if(d!=null) o[d]=tm; })); m[sel]=o; } set({asg:na,mk:m}); };
const setAsg=(tm,k,v)=>{ const na=asgRaw.map((o)=>({y:o.y.slice(),r:o.r.slice(),g:(o.g||[]).slice(),c:o.c.slice(),k:o.k.slice()})); na[sel][tm][k]=v; commit(na); };
const usedIn=(i)=>{const u={}; TEAMS.forEach((tm)=>TO[i].asg[tm].forEach((d)=>{if(d!=null) u[d]=tm;})); return u;};
const load=(d)=>{let c=0; for(let i=0;i<n;i++) TEAMS.forEach((tm)=>{ if(asgAll[i][tm].indexOf(d)>=0) c++; }); return c;};
const scorePlayer=(p,tm,pz,posOn)=>{ let s=0; if(tm==='k') s+=p.line==='PT'?0:100; else { if(p.line==='PT') s+=100; if(posOn&&pz&&p.line!==pz) s+=10; } s+=(p.s==='p'?3:0); return s; };
const fillSlot=(tm,k)=>{};
const groups=TEAMS.map((tm)=>{
  const cnt=curSlots[tm].length, used=usedIn(sel);
  const slotRows=curSlots[tm].map((pz,k)=>{ const curD=cur.asg[tm][k];
    const lst=players.slice().sort((a,b)=>scorePlayer(a,tm,pz,cur.posOn)-scorePlayer(b,tm,pz,cur.posOn)||LORD[a.line]-LORD[b.line]||a.d-b.d);
    const opts=[{v:'',l:'— Sin asignar —',sel:curD==null,dis:false}].concat(lst.map((p)=>{ const busy=used[p.d]!=null&&p.d!==curD, off=!okP(p);
      const sug=(cur.posOn&&pz&&p.line===pz)||(tm==='k'&&p.line==='PT');
      return {v:String(p.d),l:`${sug?'★ ':''}${short(p.name)} · ${p.line}${off?' ('+SNAME[p.s].toLowerCase()+')':(p.s==='p'?' (parcial)':'')}${busy?' · ya en la tarea':''}`,sel:p.d===curD,dis:busy||off}; }));
    return {lab:cur.posOn&&pz?pz:(tm==='k'?'POR':'Plaza '+(k+1)), opts, onSel:(e)=>setAsg(tm,k,e.target.value===''?null:Number(e.target.value)),
      lst:`width:44px;flex:none;font-size:10.5px;font-weight:800;color:${D2};text-align:center;border:1px solid ${D2};border-radius:6px;padding:3px 0;background:${SOFT}`,
      sst:`flex:1;min-width:0;height:30px;border-radius:8px;border:1.5px solid ${curD==null?BD:INK};background:#fff;font-size:12px;font-family:${FONT};color:${INK};padding:0 6px`}; });
  const libMod=(fn)=>{ const cs={slots:{y:curSlots.y.slice(),r:curSlots.r.slice(),g:curSlots.g.slice(),c:curSlots.c.slice(),k:curSlots.k.slice()},posOn:cur.posOn}; fn(cs); const id=tasks[sel]; const na=asgRaw.map((o)=>({y:o.y.slice(),r:o.r.slice(),g:(o.g||[]).slice(),c:o.c.slice(),k:o.k.slice()}));
    for(let i=0;i<6;i++) if(tasks[i]===id){ TEAMS.forEach((t)=>{ const L2=cs.slots[t].length; na[i][t]=na[i][t].slice(0,L2); while(na[i][t].length<L2) na[i][t].push(null); }); }
    set({libS:{...libS,[id]:cs},asg:na}); };
  const maxT=tm==='k'?3:(tm==='c'?6:9);
  return {tm:CT(cur.l,tm).n, dot:`width:11px;height:11px;border-radius:50%;background:${CT(cur.l,tm).c};border:1px solid ${INK};box-sizing:border-box;flex:none`, cnt:String(cnt), rows:slotRows,
    minus:()=>libMod((cs)=>{ if(cs.slots[tm].length>(tm==='c'||tm==='k'?0:1)) cs.slots[tm].pop(); }),
    plus:()=>libMod((cs)=>{ if(cs.slots[tm].length<maxT) cs.slots[tm].push(tm==='k'?'PT':(cur.posOn?'MC':'')); }),
    bst:`width:30px;height:28px;border-radius:8px;border:1.5px solid ${BD};background:#fff;font-weight:800;font-size:15px;font-family:${FONT};cursor:pointer;line-height:1`, hasRows:cnt>0}; });
const posToggle=[{l:'Con posiciones',st:seg(cur.posOn),pick:()=>{ const id=tasks[sel]; const cs={slots:curSlots,posOn:true}; const s2={y:curSlots.y.map((x,i)=>x||['LAT','CT','MC','EXT','DEL'][i%5]),r:curSlots.r.map((x,i)=>x||['LAT','CT','MC','EXT','DEL'][i%5]),g:curSlots.g.map((x,i)=>x||['LAT','CT','MC','EXT','DEL'][i%5]),c:curSlots.c,k:curSlots.k.map(()=> 'PT')}; set({libS:{...libS,[id]:{slots:s2,posOn:true}}}); }},
  {l:'Sin posiciones',st:seg(!cur.posOn),pick:()=>{ const id=tasks[sel]; set({libS:{...libS,[id]:{slots:curSlots,posOn:false}}}); }}];
const autoFill=()=>{ const na=asgRaw.map((o)=>({y:o.y.slice(),r:o.r.slice(),g:(o.g||[]).slice(),c:o.c.slice(),k:o.k.slice()})); const used={}; TEAMS.forEach((tm)=>na[sel][tm].forEach((d)=>{if(d!=null) used[d]=1;}));
  const loadMap={}; players.forEach((p)=>{loadMap[p.d]=load(p.d);});
  // Reparto por turnos (portero, amarillo, rojo, comodín…) para que ningún equipo se quede vacío si faltan jugadores.
  const maxK=Math.max(0,...TEAMS.map((tm)=>curSlots[tm].length));
  for(let k=0;k<maxK;k++) ['k','y','r','g','c'].forEach((tm)=>{ const pz=curSlots[tm][k]; if(pz===undefined||na[sel][tm][k]!=null) return;
    const c=players.filter((p)=>okP(p)&&!used[p.d]).sort((a,b)=>scorePlayer(a,tm,pz,cur.posOn)-scorePlayer(b,tm,pz,cur.posOn)||loadMap[a.d]-loadMap[b.d]||a.d-b.d)[0];
    if(c){ na[sel][tm][k]=c.d; used[c.d]=1; loadMap[c.d]++; } });
  commit(na); };
const clearAll=()=>{ const na=asgRaw.map((o)=>({y:o.y.slice(),r:o.r.slice(),g:(o.g||[]).slice(),c:o.c.slice(),k:o.k.slice()})); TEAMS.forEach((tm)=>{na[sel][tm]=na[sel][tm].map(()=>null);}); commit(na); };
const bal=(()=>{ if(!cur.posOn) return 'Sin posiciones: no se comprueba el equilibrio por líneas.'; const diffs=[]; ['LAT','CT','MC','EXT','DEL'].forEach((ln)=>{ const a=curSlots.y.filter((x)=>x===ln).length, b=curSlots.r.filter((x)=>x===ln).length; if(Math.abs(a-b)>1) diffs.push(ln+' '+a+'–'+b); });
  return diffs.length?'⚠ Equipos desequilibrados por líneas: '+diffs.join(', '):'✓ Equilibrio por líneas (±1) entre '+CT(cur.l,'y').n+' y '+CT(cur.l,'r').n; })();
const filled=TEAMS.reduce((a,tm)=>a+cur.asg[tm].filter((d)=>d!=null).length,0), totalS=TEAMS.reduce((a,tm)=>a+curSlots[tm].length,0);
const equipoNote=cur.des?'La hoja muestra la lista con nombre y equipo.':'La hoja no muestra la lista; los equipos se ven en los puntos de la plantilla.';
const desBtn={l:cur.des?'✓ Lista de equipos en la hoja':'Mostrar lista de equipos en la hoja',st:`width:100%;height:34px;border-radius:9px;border:1.5px solid ${cur.des?D2:BD};background:${cur.des?SOFT:'#fff'};color:${cur.des?D2:INK};font-weight:800;font-size:12px;font-family:${FONT};cursor:pointer`,pick:()=>{ const nd=des.slice(); nd[sel]=!nd[sel]; tryCfg({n,princ,des:nd,orient}); }};
// ---------- plantilla
const plRows=players.slice().sort((a,b)=>LORD[a.line]-LORD[b.line]||a.d-b.d).map((p)=>({nm:p.name+(p.s!==p.base?' · equipo: '+SNAME[p.base].toLowerCase():''),line:p.line,
  btns:['d','p','f','l'].map((s)=>({l:s==='d'?'Disp.':s==='p'?'Parc.':s==='f'?'Fuera':'Lesión',pick:()=>setStatus(p.d,s),st:`flex:1;height:26px;border-radius:7px;border:1.5px solid ${p.s===s?(s==='d'?'#16a34a':s==='p'?'#F59E0B':s==='f'?'#8A93A8':'#DC2626'):BD};background:${p.s===s?(s==='d'?'#E6F6EC':s==='p'?'#FEF3DC':s==='f'?'#EEF0F4':'#FDE7E7'):'#fff'};color:${p.s===s?INK:MUT};font-weight:700;font-size:10px;font-family:${FONT};cursor:pointer`})),
  dot:stDot(p.s,9)}));
return {
  exitStudio:env.exit, goTeams:env.goTeams, acc:AC, accS:ACS, club:env.club, footDate:env.footDate, isH:tab==='hoja', isT:tab==='tareas', isPick:pickMode, showLib, libTasks, libSes, libTabs, libTabsV:pickMode?[]:libTabs, showTabs:!pickMode, libNote:'Mes, Microciclo y Nº de sesión son obligatorios para registrar una sesión.', pickMode, sesStrip, metaSheet, sesRowsL, ...sesFilt, dlgV, pickTitle, back:()=>set({pickSlot:null,libOpen:false}), nBtnsT, sessRows, nTxt, isE:tab==='equipos', isPl:tab==='plantilla', tabs, orBtns, pBtns, taskRows, okBox, okSt:`font-size:11.5px;font-weight:700;color:${P.ok?D2:'#B42318'}`, msgs,
  allAvail, taskList, groups, posToggle, autoFill, clearAll, bal, filled:`${filled}/${totalS} plazas asignadas`, selTitle:`T${sel+1} · ${cur.l.t}`, equipoNote, desBtn, plRows,
  dotHead, sheetDims, rowsOut, tline, card, doPdf, sharePdf:async()=>{ const q=window.__pzPdf; if(!q||pdfStale) return;
    try{ const f=new File([q.blob],q.name,{type:'application/pdf'}); if(navigator.canShare&&navigator.canShare({files:[f]})){ await navigator.share({files:[f],title:q.name}); return; } }catch(e){ if(e&&e.name==='AbortError') return; }
    try{ const a=document.createElement('a'); a.href=q.url; a.download=q.name; document.body.appendChild(a); a.click(); setTimeout(()=>a.remove(),500); }catch(e2){ window.open(q.url,'_blank'); } },
  pdfBtn:st.pdfBusy?'Generando PDF…':'⬇ Descargar PDF · A4 '+(orient==='h'?'horizontal':'vertical'), pdfHint:pdfStale?'⚠ La hoja ha cambiado desde el último PDF. Pulsa «Descargar PDF» para generarlo de nuevo.':st.pdfMsg||'Un clic: se genera y se descarga la hoja en A4 con lo que ves ahora.', pdfUrl:st.pdfUrl||'', hasPdf:!!st.pdfUrl&&!pdfStale, pdfName:st.pdfName||'sesion.pdf', sections, avail:`${avail} disp. + ${part} parc. · ${players.length} total`, bajas, parc, legend, nt:'T1…T'+n+':',
  wrapSt:`flex:1;min-width:0;display:flex;align-items:center;justify-content:center;background:#E9EBE6`, sheetOk:P.ok, sw:sw+'px', ni:n,
  foot:`display:flex;align-items:center;gap:10px;font-size:9px;color:${MUT};height:36px;flex:none;overflow:hidden`
};
}
