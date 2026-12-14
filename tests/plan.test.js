'use strict';
const {loadApp,sleep}=require('./helpers/app');
module.exports={name:'Plan de práctica del día',run:async({ok})=>{
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const S=()=>HT.S,T=()=>doc.getElementById('app').textContent,D='2026-11-12';S().settings.todayOverride=D;const near=(x,y)=>Math.abs(x-y)<1e-3;
  const btn=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent===t);const dlg=()=>doc.querySelector('dialog[open]');
  const set=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('input'));el.dispatchEvent(new w.Event('change'))};
  const fld=(dl,label)=>[...dl.querySelectorAll('label.f')].find(l=>l.firstChild.textContent===label).querySelector('input,select,textarea');
  const hs=S().habits.find(h=>h.type==='qty'&&h.unit==='min')||(()=>{const x={id:'hS',name:'Saxo',cat:S().cats[0].id,type:'qty',mode:'daily',sense:'min',nature:'habit',unit:'min',od:60,ow:null,om:null,freq:null,from:'',to:'',noct:false,days:[],active:true,role:''};S().habits.push(x);return x})();
  const mk=(id,title,status,o)=>Object.assign({id,title,status,composer:'',instrument:hs.id,tempo:null,due:'',notes:''},o);
  /* ---------- sin piezas ---------- */
  ok(HT.practicePlan(45,D).items.length===0&&HT.practicePlan(45,D).pieces===0,'sin piezas el plan está vacío');
  S().pieces=[mk('mD','Terminada','done',{due:'2026-11-15'})];ok(HT.practicePlan(45,D).items.length===0,'las piezas terminadas no cuentan');
  /* ---------- datos ---------- */
  S().pieces=[mk('mA','Sonata','learning',{due:'2026-11-20',tempo:120}),mk('mB','Estudio 5','polishing'),mk('mC','Vals','ready',{due:'2027-02-01'}),mk('mD','Terminada','done'),mk('mE','Nunca','learning',{instrument:''})];
  HT.addSession({date:'2026-11-05',ref:hs.id,min:30,piece:'mA',bpm:90});HT.addSession({date:'2026-11-11',ref:hs.id,min:30,piece:'mB'});HT.addSession({date:'2026-11-10',ref:hs.id,min:30,piece:'mC'});HT.save();
  const W=id=>HT.pieceWeight(S().pieces.find(p=>p.id===id),D);
  ok(near(W('mA').w,8.733)&&W('mA').why.join('|')==='actuación en 8 días|7 días sin practicar|tempo al 75 %','Sonata (aprendiendo, actuación en 8 días, 7 días sin practicar, tempo al 75 %): peso 8,733 y los motivos');
  ok(near(W('mE').w,5.2)&&W('mE').why.join()==='aún sin practicar','una pieza que nunca has practicado pesa mucho (5,2)');
  ok(near(W('mB').w,1.333)&&W('mB').why.length===0,'una pieza practicada ayer pesa poco y no necesita motivo (1,333)');
  ok(near(W('mC').w,1)&&W('mC').why.join()==='mantenimiento','una pieza lista para tocar solo pide mantenimiento');
  /* ---------- reparto ---------- */
  const P=m=>HT.practicePlan(m,D),sum=p=>p.items.reduce((s,x)=>s+x.min,0);
  let p45=P(45);ok(p45.total===45&&p45.items.map(x=>x.piece.title+':'+x.min).join()==='Sonata:15,Nunca:10,Estudio 5:10,Vals:10'&&p45.pieces===4,'45 min: Sonata 15, Nunca 10, Estudio 5 10, Vals 10 (la terminada no entra)');
  ok(P(30).items.map(x=>x.piece.title+':'+x.min).join()==='Sonata:10,Nunca:10,Estudio 5:10','30 min: tres piezas de 10 min, las de más peso');
  ok(P(15).items.length===1&&P(15).items[0].piece.title==='Sonata'&&P(15).items[0].min===15,'15 min: una sola pieza, la más urgente');
  const p120=P(120);ok(sum(p120)===120&&p120.items.map(x=>x.piece.title+':'+x.min).join()==='Sonata:55,Nunca:35,Estudio 5:15,Vals:15','120 min: reparto proporcional al peso');
  let inv=true;for(let m=5;m<=300;m+=5){const p=P(m);if(sum(p)!==m||p.items.some(x=>x.min%5!==0||x.min<(m>=10?(p.items.length>1?10:5):5))||p.items.length>4)inv=false;for(let i=1;i<p.items.length;i++)if(p.items[i].weight>p.items[i-1].weight)inv=false}
  ok(inv,'de 5 a 300 minutos: siempre suma justo lo pedido, en bloques de 5, mínimo 10 por pieza (si hay varias), máximo 4 piezas y de mayor a menor peso');
  ok(P(47).total===45&&P(3).total===5&&P(3).items[0].min===5&&P(0).total===5&&P(null).total===5,'los minutos se redondean a bloques de 5 (mínimo 5)');
  S().pieces=[mk('mX','Solo','learning')];ok(P(60).items.length===1&&P(60).items[0].min===60,'con una sola pieza, todo el tiempo es para ella');
  S().pieces=[mk('mY','B igual','learning'),mk('mZ','A igual','learning')];const tie=P(40);ok(tie.items.map(x=>x.piece.title).join()==='A igual,B igual'&&sum(tie)===40,'con el mismo peso, desempata por título (resultado estable)');
  /* ---------- pantalla ---------- */
  S().pieces=[mk('mA','Sonata','learning',{due:'2026-11-20',tempo:120}),mk('mB','Estudio 5','polishing'),mk('mC','Vals','ready',{due:'2027-02-01'}),mk('mE','Nunca','learning',{instrument:''}),mk('mF','Otra más','ready')];HT.save();
  HT.UI.tab='estudio';HT.UI.estTab='musica';HT.render();
  ok(T().includes('Plan de práctica de hoy')&&T().includes('Tengo')&&T().includes('Sonata')&&T().includes('actuación en 8 días · 7 días sin practicar · tempo al 75 %')&&T().includes('15 min'),'Repertorio muestra el plan con los minutos y los motivos de cada pieza');
  ok(T().includes('Otra pieza queda para otro día.')||T().includes('Otras')&&T().includes('para otro día'),'indica cuántas piezas quedan para otro día');
  const sel=()=>doc.querySelector('select[aria-label="Minutos disponibles"]');ok(sel().value==='45'&&[...sel().options].map(o=>o.value).join()==='15,20,30,45,60,90,120,150','selector de minutos (por defecto 45)');
  set(sel(),'30');ok(S().settings.plan.min===30&&sel().value==='30'&&doc.querySelectorAll('button[aria-label^="Registrar sesión de"]').length===3,'cambiar los minutos recalcula el plan y se guarda');
  set(sel(),'45');
  /* registrar una sesión desde el plan */
  doc.querySelector('button[aria-label="Registrar sesión de Sonata"]').click();let d=dlg();
  ok(d.textContent.includes('Nueva sesión')&&fld(d,'Fecha').value===D&&fld(d,'Minutos').value==='15'&&fld(d,'Tipo de trabajo').value==='Práctica'&&fld(d,'Pieza o repertorio (opcional)').value==='mA'&&fld(d,'Asignatura o hábito (instrumento)').value===hs.id,'«Registrar» abre la sesión ya rellena: hoy, minutos, práctica, pieza e instrumento');
  btn(d,'Guardar').click();const ns=S().sessions[S().sessions.length-1];ok(ns.piece==='mA'&&ns.min===15&&ns.date===D&&ns.ref===hs.id,'se guarda como sesión de esa pieza');
  ok(S().sessions.length===4&&HT.pieceWeight(S().pieces[0],D).w<8.733&&T().includes('Plan de práctica de hoy'),'después de practicarla, la pieza pesa menos y el plan se recalcula');
  doc.querySelector('button[aria-label="Registrar sesión de Nunca"]').click();d=dlg();ok(fld(d,'Asignatura o hábito (instrumento)').value===''&&fld(d,'Pieza o repertorio (opcional)').value==='mE','una pieza sin instrumento abre la sesión sin instrumento para que lo elijas');btn(d,'Cancelar').click();
  /* registrar todo el plan */
  const before=S().sessions.length,items=HT.practicePlan(45,D).items,withI=items.filter(x=>x.piece.instrument);
  btn(doc,'Registrar todo el plan').click();await sleep(50);
  ok(S().sessions.length===before+withI.length&&S().sessions.slice(before).every(x=>x.date===D&&x.activity==='Práctica'&&!!x.piece&&x.ref===hs.id)&&!S().sessions.slice(before).some(x=>x.piece==='mE'),'«Registrar todo» crea una sesión por pieza con instrumento y omite las que no lo tienen');
  ok(S().sessions.slice(before).reduce((s,x)=>s+x.min,0)===withI.reduce((s,x)=>s+x.min,0),'con los minutos exactos del plan');
  w.confirm=()=>false;const b2=S().sessions.length;btn(doc,'Registrar todo el plan').click();ok(S().sessions.length===b2,'si no confirmas, no se registra nada');w.confirm=()=>true;
  S().pieces.forEach(p=>p.instrument='');HT.save();HT.render();const b3=S().sessions.length;btn(doc,'Registrar todo el plan').click();ok(S().sessions.length===b3,'sin instrumentos no se registra nada (y se avisa)');
  S().pieces=[];HT.save();HT.render();ok(T().includes('No hay piezas en curso')&&!btn(doc,'Registrar todo el plan'),'sin piezas lo explica');
  /* ---------- persistencia y datos ---------- */
  S().pieces=[mk('mA','Sonata','learning')];S().settings.plan={min:90};HT.save();const exp=JSON.parse(HT.exportData());ok(exp.settings.plan.min===90&&HT.analyzeImport(JSON.stringify(exp)).ok&&HT.SCHEMA===11,'el minutaje se exporta y no cambia el formato de datos');
  const dump={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);dump[k]=w.localStorage.getItem(k)}ok(a.errors.length===0,'sin errores de JavaScript');a.close();
  const b=await loadApp({storage:dump});b.HT.S.settings.todayOverride=D;b.HT.UI.tab='estudio';b.HT.UI.estTab='musica';b.HT.render();ok(b.doc.querySelector('select[aria-label="Minutos disponibles"]').value==='90','al volver a abrir, los minutos elegidos siguen');b.close();
}};
