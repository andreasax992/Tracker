'use strict';
const {loadApp,sleep,clone}=require('./helpers/app');const fs=require('fs'),path=require('path');
const fx=n=>fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8');
module.exports={name:'Tipos de evento editables (fusión con las antiguas categorías)',run:async({ok})=>{
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const S=()=>HT.S,T=()=>doc.getElementById('app').textContent;S().settings.todayOverride='2026-11-12';
  const btn=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent===t);const dlg=()=>doc.querySelector('dialog[open]');
  const set=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('input'));el.dispatchEvent(new w.Event('change'))};
  const fld=(dl,label)=>[...dl.querySelectorAll('label.f')].find(l=>l.firstChild.textContent===label).querySelector('input,select,textarea');
  /* ---------- migración 10 → 11 ---------- */
  const v10=clone(S());v10.schema=10;delete v10.evTypes;delete v10.mood;v10.evCats=[{id:'cA',name:'Particulares',icon:'🎓'},{id:'cB',name:'Médico',icon:'🏥'}];
  v10.events=[{id:'e1',title:'Clase',type:'other',cat:'cA',date:'2026-11-20'},{id:'e2',title:'Examen',type:'exam',cat:'cB',date:'2026-11-21'},{id:'e3',title:'Concierto',type:'concert',date:'2026-11-22'},{id:'e4',title:'Raro',type:'other',cat:'fantasma',date:'2026-11-23'}];
  const m=HT.migrate(clone(v10));
  ok(m.schema===11&&m.evTypes.map(t=>t.id).join()==='exam,concert,other,cA,cB'&&m.evTypes.slice(0,3).every(t=>t.builtin)&&!m.evTypes[3].builtin,'las categorías antiguas pasan a ser tipos (junto a los tres de serie)');
  const E=id=>m.events.find(e=>e.id===id);ok(E('e1').type==='cA'&&E('e2').type==='exam'&&E('e3').type==='concert'&&E('e4').type==='other'&&m.events.every(e=>!('cat' in e))&&m.evCats.length===0,'los eventos «otro» con categoría pasan a ese tipo; los de examen o concierto conservan el suyo; categorías inexistentes se ignoran');
  ok(HT.migrate(clone(m)).evTypes.length===5&&JSON.stringify(HT.migrate(clone(m)).events)===JSON.stringify(m.events),'migrar otra vez no cambia nada');
  /* ---------- tipos de serie siempre presentes ---------- */
  const x=clone(S());x.evTypes=[{id:'exam',name:'Prueba',icon:'🎓'}];const mx=HT.migrate(x);ok(mx.evTypes.map(t=>t.id).sort().join()==='concert,exam,other'&&mx.evTypes.find(t=>t.id==='exam').name==='Prueba'&&mx.evTypes.find(t=>t.id==='exam').builtin===true,'si faltan los tipos de serie se restauran, y el nombre que le diste al de examen se respeta');
  ok(HT.evTypeOf('zzz').id==='other'&&HT.evIconOf({type:'zzz'})==='📌'&&HT.evIconOf({type:'exam'})==='📝','un tipo desconocido se muestra como «Otro»');
  /* ---------- validar, reparar, importar ---------- */
  const exp=JSON.parse(HT.exportData());ok(exp.evTypes.length===3&&exp.meta.counts.evTypes===3&&HT.analyzeImport(JSON.stringify(exp)).ok&&HT.analyzeImport(JSON.stringify(exp)).warnings.length===0,'la exportación incluye los tipos');
  const bad=clone(exp);bad.events=[{id:'q',title:'X',type:'inventado',date:'2026-11-30'}];ok(HT.analyzeImport(JSON.stringify(bad)).warnings.some(w=>/1 eventos con un tipo que no existe/.test(w)),'un evento con un tipo inexistente: solo avisa');
  const dup=clone(exp);dup.evTypes.push(clone(dup.evTypes[0]));ok(HT.analyzeImport(JSON.stringify(dup)).errors.some(e=>/repetidos/.test(e)),'tipos con identificador repetido: se rechaza');
  const dd=clone(S());dd.evTypes[0].name=5;dd.evTypes[0].alarm='mucho';HT.sanitize(dd);ok(dd.evTypes[0].name===''&&dd.evTypes[0].alarm===null,'nombre y aviso con formato roto se reparan');
  const old=HT.analyzeImport(JSON.stringify(Object.assign(clone(JSON.parse(fx('legacy-schema1-v5.json'))))));ok(old.ok&&old.data.evTypes.length===3,'una copia antigua se importa con los tipos de serie');
  const cur=clone(S()),imp=clone(S());imp.evTypes.push({id:'tX',name:'Viajes',icon:'✈️'});imp.events=[{id:'n',title:'Vuelo',type:'tX',date:'2026-12-02'}];
  const mg=HT.applyImport(cur,imp,{mode:'sel',sets:{events:'merge'}});ok(mg.evTypes.length===4&&mg.events.some(e=>e.type==='tX')&&mg.evTypes.slice(0,3).map(t=>t.id).join()==='exam,concert,other','importar «eventos» trae sus tipos nuevos sin duplicar los de serie');
  /* ---------- gestión desde la pantalla ---------- */
  HT.UI.tab='cal';HT.render();ok(T().includes('Tipos de evento')&&T().includes('📝 Examen (0)')&&T().includes('📌 Otro (0)')&&!T().includes('Categorías de eventos'),'el calendario lista los tipos con su número de eventos y ya no habla de categorías');
  btn(doc,'+ Tipo').click();let d=dlg();set(fld(d,'Nombre'),'Clases particulares');set(fld(d,'Icono'),'🎓');set(fld(d,'Aviso al exportar al Calendario'),'15');btn(d,'Guardar').click();
  const t=S().evTypes[3];ok(t.name==='Clases particulares'&&t.icon==='🎓'&&t.alarm===15&&!t.builtin&&t.id,'tipo nuevo con nombre, icono y aviso propio (15 min)');
  S().events=[{id:'e1',title:'Con aviso',type:t.id,date:'2026-12-01',time:'17:00',notes:''}];HT.save();ok(HT.makeEventsICS({alarm:5}).includes('TRIGGER:-PT15M')&&HT.makeEventsICS({alarm:5}).includes('CATEGORIES:Clases particulares'),'el aviso del tipo manda sobre el ajuste general (15 y no 5) y se exporta como categoría');
  HT.UI.tab='cal';HT.render();[...doc.querySelectorAll('#app button')].find(b=>b.getAttribute('aria-label')==='Editar tipo Clases particulares').click();d=dlg();set(fld(d,'Nombre'),'Particulares');set(fld(d,'Aviso al exportar al Calendario'),'');btn(d,'Guardar').click();
  ok(S().evTypes[3].name==='Particulares'&&S().evTypes[3].alarm===null&&HT.makeEventsICS({alarm:5}).includes('TRIGGER:-PT5M'),'renombrar el tipo se refleja en sus eventos, y «como el ajuste general» vuelve al aviso global');
  ok(T().includes('🎓 Particulares (1)'),'el contador de eventos del tipo se actualiza');
  /* ---------- crear un tipo al añadir un evento ---------- */
  w.editEvent({title:'',type:'other',date:'2026-12-05',time:'',subject:'',notes:''});d=dlg();ok(fld(d,'Tipo').value==='other'&&[...fld(d,'Tipo').options].map(o=>o.textContent).join('|')==='📝 Examen|🎵 Concierto|📌 Otro|🎓 Particulares','el selector de tipo ofrece los tipos que existen');
  set(fld(d,'Título'),'Cita');set(fld(d,'¿Otro tipo? Escribe su nombre para crearlo'),'Gestiones');set(fld(d,'Icono del tipo nuevo'),'💼');btn(d,'Guardar').click();
  const g=S().evTypes.find(q=>q.name==='Gestiones');ok(g&&g.icon==='💼'&&S().events.find(e=>e.title==='Cita').type===g.id&&S().evTypes.length===5,'«Gestiones» se crea al guardar el evento, sin pasos aparte, y queda para los siguientes');
  w.editEvent({title:'',type:'other',date:'2026-12-06',time:'',subject:'',notes:''});ok([...fld(dlg(),'Tipo').options].some(o=>o.textContent==='💼 Gestiones'),'ya aparece en el selector de un evento nuevo');btn(dlg(),'Cancelar').click();
  /* ---------- modo examen y sugerencias siguen funcionando ---------- */
  S().events=[{id:'ex',title:'Examen de prueba',type:'exam',date:'2026-11-20',time:'',subject:S().subjects[0].id,notes:''}];S().evTypes.find(q=>q.id==='exam').name='Prueba escrita';HT.save();
  ok(HT.examsUpcoming('2026-11-12',30).length===1&&HT.evTypeOf('exam').name==='Prueba escrita','el modo examen usa el identificador del tipo, así que renombrarlo no lo rompe');
  /* ---------- persistir ---------- */
  const nT=S().evTypes.length,dump={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);dump[k]=w.localStorage.getItem(k)}ok(a.errors.length===0,'sin errores de JavaScript');a.close();
  const b=await loadApp({storage:dump});ok(b.HT.S.evTypes.length===nT&&b.HT.evTypeOf('exam').name==='Prueba escrita'&&b.HT.S.evTypes.some(q=>q.name==='Gestiones'),'al volver a abrir, los tipos y sus cambios siguen');b.close();
}};
