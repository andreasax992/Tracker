'use strict';
const {loadApp,sleep,clone}=require('./helpers/app');const fs=require('fs'),path=require('path');
const fx=n=>fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8');
module.exports={name:'Balance semanal (bloque G): cálculo, pantalla, notas y resumen',run:async({ok})=>{
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const S=()=>HT.S;S().settings.todayOverride='2026-10-21';const near=(x,y)=>Math.abs(x-y)<1e-9;
  const fld=(dl,label)=>[...dl.querySelectorAll('label.f')].find(l=>l.firstChild.textContent===label).querySelector('input,select,textarea');
  const set=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('input'));el.dispatchEvent(new w.Event('change'))};
  const btn=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent===t);
  const hid=n=>S().habits.find(h=>h.name===n).id,sid=S().subjects[0].id,cl=S().classes.find(c=>c.day===1)||S().classes[0];
  ok(Array.isArray(S().weekNotes)&&HT.SCHEMA===11,'datos nuevos: notas semanales y formato 11');
  const v6=clone(S());delete v6.weekNotes;v6.schema=6;ok(HT.migrate(v6).schema===11&&Array.isArray(HT.migrate(clone(v6)).weekNotes),'migración 6→7 añade las notas sin tocar nada más');
  const m1=HT.migrate(JSON.parse(fx('legacy-schema1-v1.json')));ok(m1.schema===11&&m1.weekNotes.length===0&&m1.evTypes.length===3,'una copia del formato 1 migra en cadena hasta el 11');
  /* ---------- datos de la semana 19–25 oct (hoy es el 21) y la anterior ---------- */
  const tHab=S().habits.find(h=>h.type==='qty'&&h.unit==='min')||(()=>{const x={id:'hMin',name:'Saxo (práctica)',cat:S().cats[0].id,type:'qty',mode:'daily',sense:'min',nature:'habit',unit:'min',od:60,ow:null,om:null,freq:null,from:'',to:'',noct:false,days:[],active:true,role:''};S().habits.push(x);return x})();
  HT.setLog('2026-10-19','a:'+cl.id,'yes');const clsH=HT.dayClassHours('2026-10-19');
  HT.setLog('2026-10-20',sid,1);HT.addSession({date:'2026-10-20',ref:sid,min:45});HT.setLog('2026-10-14',sid,0.5);
  HT.addSession({date:'2026-10-19',ref:tHab.id,min:30});HT.setLog('2026-10-20',tHab.id,20);
  for(const [d,v] of [['2026-10-19','yes'],['2026-10-20','yes'],['2026-10-21','no']])HT.setLog(d,hid('Planificar el día'),v);
  HT.setLog('2026-10-20',hid('Hora de acostarse'),'23:30');HT.setLog('2026-10-20',hid('Hora de despertar'),'07:00');
  S().tasks.push({id:'k1',subject:'',title:'Entregada',due:'2026-10-22',est:1,done:0,priority:'mid',status:'done',notes:'',sub:[]},{id:'k2',subject:'',title:'Atrasada',due:'2026-10-20',est:1,done:0,priority:'mid',status:'todo',notes:'',sub:[]},{id:'k3',subject:'',title:'Para la semana que viene',due:'2026-10-27',est:1,done:0,priority:'mid',status:'todo',notes:'',sub:[]});
  S().topics.push({id:'r1',title:'Tema A',subject:'',start:'2026-10-18',step:1,next:'2026-10-28',last:'2026-10-20',status:'active',history:[{date:'2026-10-20',res:'good'}]});
  S().goals.push({id:'g1',title:'Meta vencida',project:'',kind:'manual',cur:1,target:5,to:'2026-10-20'});
  S().projects.push({id:'p1',name:'Memoria',status:'active',due:'2026-11-30'});S().goals.push({id:'g2',title:'Mitad',project:'p1',kind:'manual',cur:2,target:4});
  S().events=[{id:'e1',title:'Concierto',type:'concert',date:'2026-10-27',time:'19:00',notes:''}];HT.save();
  const b=HT.weekBalance('2026-10-19'),c=b.cur,p=b.prev;
  ok(b.from==='2026-10-19'&&b.to==='2026-10-25'&&b.partial===true&&c.days===3,'semana en curso: 3 días contados (19, 20 y 21)');
  ok(near(c.cls,clsH)&&clsH>0,'horas de clase: las de la asistencia registrada');
  ok(near(c.study,1.75),'horas de estudio: 1 h a mano + 45 min en sesión');
  ok(near(c.habH,50/60),'horas de hábitos de tiempo: 30 min de sesión + 20 a mano');
  ok(c.sessions===2&&c.sessMin===75,'sesiones de la semana: 2 (75 min)');
  let met=0,ev=0;for(const h of S().habits.filter(x=>x.active!==false)){const e=HT.evalHabit(h,'2026-10-19','2026-10-21');met+=e.met;ev+=e.ev}
  ok(c.met===met&&c.ev===ev&&ev>=3&&near(c.pct,met/ev),'cumplimiento: suma de todos los hábitos activos ('+met+'/'+ev+')');
  ok(near(c.sleep,7.5),'sueño medio de los días con datos');
  ok(c.att&&c.att.yes>=1,'asistencia de la semana');
  ok(c.reviews===1,'repasos hechos en la semana');
  ok(p&&near(p.study,0.5)&&p.days===1,'semana anterior: solo se compara con los mismos días que existen desde el inicio del seguimiento');
  ok(b.tasks.due===2&&b.tasks.done===1&&b.tasks.overdue===1,'entregas: 2 de la semana, 1 hecha, 1 atrasada');
  ok(b.goals.late.length===1&&b.goals.late[0].id==='g1'&&b.goals.total===2,'objetivos vencidos sin cumplir');
  ok(b.projects.length===1&&near(b.projects[0].r.pct,0.5),'proyectos activos con su progreso');
  ok(b.next.from==='2026-10-26'&&b.next.events.length===1&&b.next.deliveries.length===1&&b.next.deliveries[0].id==='k3'&&b.next.reviews===1&&b.next.classes>0,'próxima semana: eventos, entregas, repasos y clases');
  const early=HT.weekBalance('2026-10-12');ok(early.cur.days===5&&early.partial===false&&early.prev===null,'una semana pasada se cuenta entera; sin semana anterior si es antes del inicio');
  ok(HT.weekBalance('2026-10-05').cur.days===0&&HT.weekBalance('2026-10-26').cur.days===0,'semanas anteriores al inicio o futuras: sin días');
  /* ---------- resumen en texto ---------- */
  S().diary.push({id:'dd',date:'2026-10-20',item:'',min:5,text:'SECRETO DEL DIARIO'});HT.save();
  const tx=HT.balanceText(HT.weekBalance('2026-10-19'));
  ok(tx.includes('Balance semanal')&&tx.includes('(semana en curso, 3 días)')&&tx.includes('Horas de estudio (asignaturas): 1,8 h')&&tx.includes('vs semana anterior')&&tx.includes('Entregas de la semana: 1 de 2')&&tx.includes('Meta vencida')&&tx.includes('Proyecto «Memoria»: 50 %'),'el resumen en texto incluye las cifras principales y la comparación');
  ok(!tx.includes('SECRETO')&&!tx.includes('Concerta')&&!tx.includes('Magnesio'),'el resumen no incluye el diario ni nombres de hábitos');
  /* ---------- pantalla ---------- */
  HT.UI.tab='informe';HT.UI.repMode='mes';HT.render();ok(doc.getElementById('app').textContent.includes('Informe de Octubre 2026')&&!!btn(doc,'Semanal'),'Informe mantiene el mensual y ofrece la vista semanal');
  btn(doc,'Semanal').click();const T=()=>doc.getElementById('app').textContent;
  ok(T().includes('Semana del 19/10 al 25/10 (en curso)')&&T().includes('Horas de la semana')&&T().includes('Próxima semana')&&T().includes('1,8 h')&&!T().includes('NaN')&&!T().includes('undefined'),'vista semanal con horas, próxima semana y sin NaN');
  ok(T().includes('Meta vencida')&&T().includes('Memoria')&&T().includes('▲'),'muestra objetivos vencidos, proyectos y la comparación con la semana anterior');
  ok(doc.querySelectorAll('#app .bar, #app [class*=bar]').length>0,'incluye gráfico de barras');
  doc.querySelector('button[aria-label="Semana anterior"]').click();ok(HT.UI.wk==='2026-10-12'&&T().includes('Semana del 12/10 al 18/10')&&!T().includes('(en curso)')&&!!btn(doc,'Esta semana'),'navegar a la semana anterior');
  btn(doc,'Esta semana').click();ok(HT.UI.wk==='2026-10-19'&&!btn(doc,'Esta semana'),'volver a esta semana');
  doc.querySelector('button[aria-label="Semana siguiente"]').click();ok(T().includes('anterior al inicio')||T().includes('aún no ha empezado'),'una semana futura avisa de que no hay datos');doc.querySelector('button[aria-label="Semana anterior"]').click();
  btn(doc,'📋 Copiar resumen').click();await sleep(100);const ta=doc.querySelector('dialog[open] textarea');ok(!!ta&&ta.value.includes('Balance semanal')&&ta.readOnly,'copiar resumen (sin portapapeles disponible): lo muestra para copiarlo a mano');btn(doc.querySelector('dialog[open]'),'Cerrar').click();
  /* ---------- notas de la semana ---------- */
  btn(doc,'+ Añadir').click();let dl=doc.querySelector('dialog[open]');set(fld(dl,'Qué ha ido bien'),'Constancia con el saxo');set(fld(dl,'Foco de la próxima semana'),'Entrega de la memoria');btn(dl,'Guardar').click();
  const n=S().weekNotes[0];ok(S().weekNotes.length===1&&n.week==='2026-10-19'&&n.well==='Constancia con el saxo'&&n.focus==='Entrega de la memoria'&&n.improve===''&&!!n.mod,'nota semanal guardada para el lunes de esa semana');
  ok(T().includes('Constancia con el saxo')&&T().includes('Foco de la próxima semana')&&!!btn(doc,'Editar'),'la nota se muestra en el balance');
  ok(HT.balanceText(HT.weekBalance('2026-10-19')).includes('Ha ido bien: Constancia con el saxo'),'y entra en el resumen en texto');
  btn(doc,'Editar').click();dl=doc.querySelector('dialog[open]');set(fld(dl,'Qué mejorar'),'Dormir antes');btn(dl,'Guardar').click();ok(S().weekNotes.length===1&&S().weekNotes[0].improve==='Dormir antes','editar la nota no crea otra');
  btn(doc,'Editar').click();dl=doc.querySelector('dialog[open]');['Qué ha ido bien','Qué mejorar','Foco de la próxima semana'].forEach(l=>set(fld(dl,l),''));btn(dl,'Guardar').click();ok(S().weekNotes.length===0,'dejar la nota vacía la elimina');
  btn(doc,'+ Añadir').click();dl=doc.querySelector('dialog[open]');set(fld(dl,'Qué ha ido bien'),'x');btn(dl,'Guardar').click();btn(doc,'Editar').click();btn(doc.querySelector('dialog[open]'),'Eliminar').click();ok(S().weekNotes.length===0,'eliminar la nota desde el formulario');
  btn(doc,'Mensual').click();ok(T().includes('Informe de Octubre 2026'),'volver al informe mensual');
  /* ---------- exportar, importar, validar ---------- */
  S().weekNotes.push({id:'w1',week:'2026-10-12',well:'a',improve:'b',focus:'c'});HT.save();const exp=JSON.parse(HT.exportData());
  ok(exp.weekNotes.length===1&&exp.meta.counts.weekNotes===1&&HT.analyzeImport(JSON.stringify(exp)).ok&&HT.analyzeImport(JSON.stringify(exp)).warnings.length===0,'la exportación incluye las notas semanales');
  const bad=clone(exp);bad.weekNotes[0].week='ayer';ok(HT.analyzeImport(JSON.stringify(bad)).warnings.some(x=>/notas semanales con fecha no válida/.test(x)),'nota con fecha rota: solo avisa');
  const dup=clone(exp);dup.weekNotes.push(clone(dup.weekNotes[0]));ok(HT.analyzeImport(JSON.stringify(dup)).errors.some(x=>/repetidos/.test(x)),'notas con identificador repetido: se rechaza');
  const cur=clone(S()),imp=clone(S());imp.weekNotes=[{id:'w9',week:'2026-10-19',well:'z',improve:'',focus:''}];
  ok(HT.applyImport(cur,imp,{mode:'sel',sets:{weekNotes:'merge'}}).weekNotes.length===2&&HT.applyImport(cur,imp,{mode:'sel',sets:{weekNotes:'replace'}}).weekNotes.length===1,'importar solo notas semanales (añadir o reemplazar)');
  ok(HT.analyzeImport(fx('legacy-schema1-v5.json')).data.weekNotes.length===0,'una copia antigua se importa con notas vacías');
  /* ---------- persistencia ---------- */
  HT.save();const dump={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);dump[k]=w.localStorage.getItem(k)}const before=JSON.stringify(HT.weekBalance('2026-10-19').cur);a.close();
  const r=await loadApp({storage:dump});r.HT.S.settings.todayOverride='2026-10-21';ok(JSON.stringify(r.HT.weekBalance('2026-10-19').cur)===before&&r.HT.S.weekNotes.length===1,'al volver a abrir, el balance se recalcula igual y las notas siguen');r.close();
}};
